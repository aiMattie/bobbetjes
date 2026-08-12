/**
 * lib/githubAnalyzer.server.ts
 * Server-only: analyzes a cloned GitHub repo using Node.js fs operations.
 * Do NOT import this from client components — use lib/githubAnalyzer.ts instead.
 */

import { buildFileTree, readRepoFile, type FileTreeEntry } from './github';
import type { RepoContext } from './githubAnalyzer';

// Re-export RepoContext for convenience
export type { RepoContext };

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const KEY_FILE_PATHS = [
  'README.md',
  'readme.md',
  'package.json',
  'tsconfig.json',
  'pyproject.toml',
  'Cargo.toml',
  'go.mod',
  'requirements.txt',
  'Gemfile',
  'docker-compose.yml',
  'docker-compose.yaml',
  'Dockerfile',
  '.env.example',
];

const MAX_FILE_CHARS = 8000;

// ---------------------------------------------------------------------------
// Tech stack detection
// ---------------------------------------------------------------------------

const PACKAGE_JSON_TECH_MAP: [string, string][] = [
  ['next', 'Next.js'],
  ['react', 'React'],
  ['vue', 'Vue'],
  ['svelte', 'Svelte'],
  ['express', 'Express'],
  ['typescript', 'TypeScript'],
  ['tailwindcss', 'Tailwind CSS'],
  ['prisma', 'Prisma'],
  ['drizzle-orm', 'Drizzle'],
  ['mongoose', 'MongoDB'],
];

function detectTechStack(
  packageJson: Record<string, unknown> | null,
  fileTree: string[],
): string[] {
  const stack = new Set<string>();

  if (packageJson) {
    const deps = {
      ...((packageJson.dependencies as Record<string, unknown>) ?? {}),
      ...((packageJson.devDependencies as Record<string, unknown>) ?? {}),
    };

    for (const [pkg, label] of PACKAGE_JSON_TECH_MAP) {
      if (pkg in deps) {
        stack.add(label);
      }
    }

    stack.add('Node.js');
  } else {
    const extMap: [RegExp, string][] = [
      [/\.py$/, 'Python'],
      [/\.rs$/, 'Rust'],
      [/\.go$/, 'Go'],
      [/\.rb$/, 'Ruby'],
    ];

    for (const filePath of fileTree) {
      for (const [re, label] of extMap) {
        if (re.test(filePath)) {
          stack.add(label);
        }
      }
    }
  }

  return Array.from(stack);
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function flattenFileTree(entries: FileTreeEntry[], maxEntries: number = 500): string[] {
  const result: string[] = [];

  function walk(items: FileTreeEntry[]) {
    for (const item of items) {
      if (result.length >= maxEntries) return;
      if (item.type === 'directory') {
        result.push(item.path + '/');
        if (item.children) walk(item.children);
      } else {
        result.push(item.path);
      }
    }
  }

  walk(entries);
  return result;
}

function buildSummary(
  packageJson: Record<string, unknown> | null,
  techStack: string[],
  fileTree: string[],
): string {
  const parts: string[] = [];

  if (packageJson?.name) {
    parts.push(`Project: ${packageJson.name}`);
  }

  if (techStack.length > 0) {
    parts.push(`Tech stack: ${techStack.join(', ')}`);
  }

  const fileCount = fileTree.filter(f => !f.endsWith('/')).length;
  parts.push(`${fileCount} bestanden gevonden`);

  const topLevelDirs = new Set<string>();
  for (const f of fileTree) {
    const slash = f.indexOf('/');
    if (slash !== -1) topLevelDirs.add(f.slice(0, slash));
  }
  if (topLevelDirs.size > 0) {
    parts.push(`Mappen: ${Array.from(topLevelDirs).slice(0, 10).join(', ')}`);
  }

  return parts.join(' | ');
}

// ---------------------------------------------------------------------------
// Main export: analyzeRepo (server-only)
// ---------------------------------------------------------------------------

export async function analyzeRepo(clonePath: string): Promise<RepoContext> {
  const treeEntries = await buildFileTree(clonePath);
  const fileTree = flattenFileTree(treeEntries);

  const keyFiles: { path: string; content: string }[] = [];
  let readme: string | null = null;
  let packageJson: Record<string, unknown> | null = null;

  for (const relPath of KEY_FILE_PATHS) {
    const content = await readRepoFile(clonePath, relPath);
    if (content === null) continue;

    const truncated =
      content.length > MAX_FILE_CHARS
        ? content.slice(0, MAX_FILE_CHARS) + '\n... [afgekapt]'
        : content;

    keyFiles.push({ path: relPath, content: truncated });

    if (relPath.toLowerCase() === 'readme.md' && readme === null) {
      readme = truncated;
    }

    if (relPath === 'package.json' && packageJson === null) {
      try {
        packageJson = JSON.parse(content) as Record<string, unknown>;
      } catch {
        // malformed JSON
      }
    }
  }

  const techStack = detectTechStack(packageJson, fileTree);
  const summary = buildSummary(packageJson, techStack, fileTree);

  return { fileTree, readme, packageJson, techStack, summary, keyFiles };
}
