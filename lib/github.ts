/**
 * GitHub API client for cloning repos, reading files, committing changes, and creating PRs.
 * Server-side only — do NOT add 'use client'.
 */

import { promises as fs } from 'fs';
import path from 'path';
import simpleGit, { SimpleGit } from 'simple-git';
import { cloneRoot } from '@/lib/env';
import { safeJoin } from '@/lib/security';

/**
 * Every clone lives under this root, one directory per project. Nothing else
 * on the host is reachable through the GitHub-mode file APIs, which all
 * resolve their paths against it.
 */
const CLONE_DIR = () => cloneRoot();

/** Commit identity. Configurable so a self-hoster is not impersonating us. */
const GIT_USER_NAME = process.env.GIT_COMMIT_NAME ?? 'Bobbetjes Bot';
const GIT_USER_EMAIL = process.env.GIT_COMMIT_EMAIL ?? 'bobbetjes-bot@users.noreply.github.com';

/** GitHub owner/repo charset. Excludes path separators, '..' and shell-ish input. */
export const GH_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/;

/**
 * HTTPS remote for a repo. When a token is supplied it is embedded for
 * authentication; git stores it only in memory for the duration of the call
 * because we never write it to the on-disk remote config (see withToken()).
 */
function httpsRemote(owner: string, repo: string, token?: string): string {
  const auth = token ? `x-access-token:${encodeURIComponent(token)}@` : '';
  return `https://${auth}github.com/${owner}/${repo}.git`;
}

/** Strips a token out of anything we are about to log or re-throw. */
function redact(message: string): string {
  return message.replace(/x-access-token:[^@]+@/g, 'x-access-token:***@');
}

const SKIP_DIRS = new Set([
  'node_modules',
  '.git',
  '.next',
  '.nuxt',
  'dist',
  'build',
  '.turbo',
  '.cache',
  'coverage',
  '__pycache__',
  '.venv',
  'venv',
  '.mypy_cache',
  'target',
  'vendor',
  '.bundle',
]);

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface GitHubRepo {
  owner: string;
  repo: string;
}

export interface FileTreeEntry {
  name: string;
  path: string;
  type: 'file' | 'directory';
  children?: FileTreeEntry[];
}

// ---------------------------------------------------------------------------
// parseGitHubUrl
// ---------------------------------------------------------------------------

/**
 * Parse a GitHub URL into {owner, repo}.
 * Accepts https://github.com/owner/repo, git@github.com:owner/repo, and plain owner/repo.
 * Strips trailing slashes and .git suffixes.
 */
export function parseGitHubUrl(url: string): GitHubRepo | null {
  if (!url || typeof url !== 'string') return null;

  const trimmed = url.trim().replace(/\/+$/, '').replace(/\.git$/, '');

  const accept = (owner: string, repo: string): GitHubRepo | null =>
    GH_NAME.test(owner) && GH_NAME.test(repo) ? { owner, repo } : null;

  // SSH: git@github.com:owner/repo
  const sshMatch = trimmed.match(/^git@github\.com:([^/]+)\/(.+)$/);
  if (sshMatch) return accept(sshMatch[1], sshMatch[2]);

  // HTTPS: https://github.com/owner/repo
  const httpsMatch = trimmed.match(/^https?:\/\/github\.com\/([^/]+)\/([^/]+)$/);
  if (httpsMatch) return accept(httpsMatch[1], httpsMatch[2]);

  // Plain: owner/repo
  const plainMatch = trimmed.match(/^([^/\s]+)\/([^/\s]+)$/);
  if (plainMatch) return accept(plainMatch[1], plainMatch[2]);

  return null;
}

// ---------------------------------------------------------------------------
// cloneRepo
// ---------------------------------------------------------------------------

/**
 * Shallow-clone a GitHub repository to {CLONE_DIR}/{projectId}/.
 * Clones over HTTPS using the caller's own OAuth token, so a user can only
 * reach repositories their token already grants — the host's SSH identity is
 * never used on a visitor's behalf.
 * If the directory already exists it is removed first.
 * Returns the absolute path to the cloned directory.
 */
export async function cloneRepo(
  repoUrl: string,
  projectId: string,
  branch?: string,
  accessToken?: string,
): Promise<string> {
  const parsed = parseGitHubUrl(repoUrl);
  if (!parsed) {
    // Anything that is not a github.com owner/repo is refused. git supports
    // transports such as file:// and ext::<command>, so accepting a raw URL
    // here would hand the caller local file access and command execution.
    throw new Error('Only github.com repositories are supported');
  }

  // One directory per project inside the clone root, resolved through
  // safeJoin so a crafted id cannot escape it.
  const clonePath = safeJoin(CLONE_DIR(), projectId);

  await fs.rm(clonePath, { recursive: true, force: true });
  await fs.mkdir(clonePath, { recursive: true });

  const args: string[] = ['--depth', '1', '--no-tags', '--single-branch'];
  if (branch) {
    if (!/^[A-Za-z0-9._\/-]{1,255}$/.test(branch) || branch.includes('..')) {
      throw new Error('Invalid branch name');
    }
    args.push('--branch', branch);
  }

  const git: SimpleGit = simpleGit();
  try {
    await git.clone(httpsRemote(parsed.owner, parsed.repo, accessToken), clonePath, args);
  } catch (e) {
    throw new Error(redact(e instanceof Error ? e.message : 'Clone failed'));
  }

  // Point the stored remote at the token-free URL so no credential ends up in
  // .git/config on disk.
  await simpleGit(clonePath).remote([
    'set-url',
    'origin',
    httpsRemote(parsed.owner, parsed.repo),
  ]);

  return clonePath;
}

/**
 * Runs `fn` with the token-bearing remote configured, then restores the
 * token-free remote — including when `fn` throws.
 */
async function withToken<T>(
  git: SimpleGit,
  accessToken: string | undefined,
  fn: () => Promise<T>,
): Promise<T> {
  const remoteUrl = ((await git.remote(['get-url', 'origin'])) as string).trim();
  const parsed = parseGitHubUrl(remoteUrl);
  if (!parsed) {
    throw new Error('Repository remote is not a github.com repository');
  }

  if (accessToken) {
    await git.remote(['set-url', 'origin', httpsRemote(parsed.owner, parsed.repo, accessToken)]);
  }
  try {
    return await fn();
  } catch (e) {
    throw new Error(redact(e instanceof Error ? e.message : 'Git operation failed'));
  } finally {
    await git
      .remote(['set-url', 'origin', httpsRemote(parsed.owner, parsed.repo)])
      .catch(() => {});
  }
}

// ---------------------------------------------------------------------------
// buildFileTree
// ---------------------------------------------------------------------------

/**
 * Recursively list files under clonePath/relativePath up to maxDepth levels.
 * Skips node_modules, .git, .next, and other noisy directories.
 */
export async function buildFileTree(
  clonePath: string,
  relativePath: string = '',
  depth: number = 4,
): Promise<FileTreeEntry[]> {
  if (depth <= 0) return [];

  const absDir = relativePath ? path.join(clonePath, relativePath) : clonePath;

  let entries: string[];
  try {
    entries = await fs.readdir(absDir);
  } catch {
    return [];
  }

  const result: FileTreeEntry[] = [];

  for (const name of entries.sort()) {
    if (SKIP_DIRS.has(name)) continue;

    const absPath = path.join(absDir, name);
    const relPath = relativePath ? `${relativePath}/${name}` : name;

    let stat;
    try {
      stat = await fs.stat(absPath);
    } catch {
      continue;
    }

    if (stat.isDirectory()) {
      const children = await buildFileTree(clonePath, relPath, depth - 1);
      result.push({ name, path: relPath, type: 'directory', children });
    } else {
      result.push({ name, path: relPath, type: 'file' });
    }
  }

  return result;
}

// ---------------------------------------------------------------------------
// readRepoFile
// ---------------------------------------------------------------------------

/**
 * Read a single file from the cloned repository.
 * Returns the file contents as a string, or null if the file doesn't exist.
 */
export async function readRepoFile(
  clonePath: string,
  filePath: string,
): Promise<string | null> {
  // safeJoin, not path.join: filePath reaches here from LLM output and from
  // request bodies, so '../..' must not resolve outside the clone.
  let absPath: string;
  try {
    absPath = safeJoin(clonePath, filePath);
  } catch {
    return null;
  }
  try {
    const content = await fs.readFile(absPath, 'utf-8');
    return content;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// commitAndPush
// ---------------------------------------------------------------------------

/**
 * Create a new branch, stage all changes, commit, and push to GitHub.
 * Uses the provided accessToken for authentication over HTTPS.
 */
export async function commitAndPush(
  clonePath: string,
  branchName: string,
  commitMessage: string,
  accessToken?: string,
): Promise<void> {
  const git: SimpleGit = simpleGit(clonePath);

  await git.addConfig('user.email', GIT_USER_EMAIL);
  await git.addConfig('user.name', GIT_USER_NAME);

  await withToken(git, accessToken, async () => {
    await git.checkoutLocalBranch(branchName);
    await git.add('.');
    await git.commit(commitMessage);
    await git.push('origin', branchName, ['--set-upstream']);
  });
}

/**
 * Commit everything in the working tree onto an existing branch and push it.
 * Used for follow-up commits on a pull request that is already open.
 */
export async function commitAndPushToBranch(
  clonePath: string,
  branchName: string,
  commitMessage: string,
  accessToken?: string,
): Promise<void> {
  const git: SimpleGit = simpleGit(clonePath);

  await git.addConfig('user.email', GIT_USER_EMAIL);
  await git.addConfig('user.name', GIT_USER_NAME);

  await withToken(git, accessToken, async () => {
    await git.add('.');
    await git.commit(commitMessage);
    await git.push('origin', branchName);
  });
}

// ---------------------------------------------------------------------------
// createPullRequest
// ---------------------------------------------------------------------------

/**
 * Create a pull request via the GitHub REST API.
 * Returns the PR URL and number.
 */
export async function createPullRequest(
  owner: string,
  repo: string,
  branchName: string,
  title: string,
  body: string,
  accessToken: string,
  baseBranch: string = 'main',
): Promise<{ url: string; number: number }> {
  const response = await fetch(
    `https://api.github.com/repos/${owner}/${repo}/pulls`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/vnd.github+json',
        'Content-Type': 'application/json',
        'X-GitHub-Api-Version': '2022-11-28',
      },
      body: JSON.stringify({
        title,
        body,
        head: branchName,
        base: baseBranch,
      }),
    },
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`GitHub API error ${response.status}: ${errorText}`);
  }

  const data = await response.json() as { html_url: string; number: number };
  return { url: data.html_url, number: data.number };
}

// ---------------------------------------------------------------------------
// createRepo
// ---------------------------------------------------------------------------

export interface CreateRepoResult {
  owner: string;
  repo: string;
  url: string;
  defaultBranch: string;
}

/**
 * Create a new GitHub repository via the REST API.
 * If `org` is provided, creates under that organisation; otherwise under the authenticated user.
 * The repo is initialised with a default branch so it is immediately cloneable.
 */
export async function createRepo(
  name: string,
  accessToken: string,
  org?: string,
  /** Private by default: a repo can always be opened up later, not closed. */
  isPrivate = true,
): Promise<CreateRepoResult> {
  if (!GH_NAME.test(name)) {
    throw new Error('Invalid repository name');
  }
  if (org !== undefined && !GH_NAME.test(org)) {
    throw new Error('Invalid organisation name');
  }

  const endpoint = org
    ? `https://api.github.com/orgs/${org}/repos`
    : 'https://api.github.com/user/repos';

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
      'X-GitHub-Api-Version': '2022-11-28',
    },
    body: JSON.stringify({ name, auto_init: true, private: isPrivate }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`GitHub API error ${response.status}: ${errorText}`);
  }

  const data = await response.json() as {
    owner: { login: string };
    name: string;
    html_url: string;
    default_branch: string;
  };

  return {
    owner: data.owner.login,
    repo: data.name,
    url: data.html_url,
    defaultBranch: data.default_branch,
  };
}

// ---------------------------------------------------------------------------
// pushToMain
// ---------------------------------------------------------------------------

/**
 * Stage all changes in `clonePath`, commit with `commitMessage`, and push directly to main.
 * Unlike `commitAndPush`, this does NOT create a new branch — it pushes to the existing main branch.
 */
export async function pushToMain(
  clonePath: string,
  commitMessage: string,
  accessToken?: string,
): Promise<void> {
  const git: SimpleGit = simpleGit(clonePath);

  await git.addConfig('user.email', GIT_USER_EMAIL);
  await git.addConfig('user.name', GIT_USER_NAME);

  await withToken(git, accessToken, async () => {
    await git.add('.');
    await git.commit(commitMessage);
    await git.push('origin', 'main');
  });
}

// ---------------------------------------------------------------------------
// cleanupClone
// ---------------------------------------------------------------------------

/**
 * Remove the cloned repository directory for the given projectId.
 */
export async function cleanupClone(projectId: string): Promise<void> {
  const clonePath = safeJoin(CLONE_DIR(), projectId);
  await fs.rm(clonePath, { recursive: true, force: true });
}
