import { NextRequest, NextResponse } from 'next/server';
import { commitAndPush, createPullRequest, GH_NAME } from '@/lib/github';
import { getGitHubToken } from '@/lib/github.auth';
import { verifySameOrigin } from '@/lib/security';

function slugify(text: string, maxLen: number): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, maxLen);
}

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const ghToken = (await getGitHubToken(request)) ?? process.env.GITHUB_TOKEN ?? '';
  if (!ghToken) {
    return NextResponse.json(
      { error: 'Geen GitHub token beschikbaar — log in via GitHub' },
      { status: 401 },
    );
  }

  const body = await request.json();
  const {
    projectId,
    clonePath,
    owner,
    repo,
    baseBranch = 'main',
    title,
    body: prBodyParam,
    taskSummary,
  } = body as {
    projectId: string;
    clonePath: string;
    owner: string;
    repo: string;
    baseBranch?: string;
    title: string;
    body?: string;
    taskSummary?: string[];
  };

  if (!projectId || !clonePath || !owner || !repo || !title) {
    return NextResponse.json(
      { error: 'Verplichte velden ontbreken: projectId, clonePath, owner, repo, title' },
      { status: 400 },
    );
  }

  const isValidBranch = (b: string) => /^[A-Za-z0-9._/-]{1,255}$/.test(b) && !b.includes('..');
  if (!GH_NAME.test(owner) || !GH_NAME.test(repo) || !isValidBranch(baseBranch)) {
    return NextResponse.json({ error: 'Ongeldige owner, repo of baseBranch' }, { status: 400 });
  }

  // Generate branch name: bobbetjes/{first 8 chars of projectId}-{slugified title max 30 chars}
  const idPrefix = projectId.replace(/-/g, '').slice(0, 8);
  const titleSlug = slugify(title, 30);
  const branchName = `bobbetjes/${idPrefix}-${titleSlug}`;

  // Build PR body
  const taskLines =
    taskSummary && taskSummary.length > 0
      ? taskSummary.map((t) => `- ${t}`).join('\n')
      : '';

  const prBody =
    prBodyParam ??
    [
      '## Wijzigingen door Bobbetjes B.V. ★',
      '',
      taskLines ? '### Uitgevoerde taken\n' + taskLines : '',
      '',
      '---',
      '_Gegenereerd door [Bobbetjes B.V.](https://bobbetjes.nl) — jouw virtuele AI softwarebedrijf ★_',
    ]
      .filter((line, i, arr) => !(line === '' && arr[i - 1] === ''))
      .join('\n')
      .trim();

  const commitMessage = `feat: ${title}\n\nGegenereerd door Bobbetjes B.V. ★`;

  try {
    await commitAndPush(clonePath, branchName, commitMessage);

    const { default: simpleGit } = await import('simple-git');
    const git = simpleGit(clonePath);
    const log = await git.log({ maxCount: 1 });
    const headSha = log.latest?.hash ?? '';

    const pr = await createPullRequest(
      owner,
      repo,
      branchName,
      title,
      prBody,
      ghToken,
      baseBranch,
    );

    return NextResponse.json({ prUrl: pr.url, prNumber: pr.number, branchName, headSha });
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : 'PR aanmaken mislukt';
    return NextResponse.json({ error: errMsg }, { status: 500 });
  }
}
