// app/api/github/clone/route.ts

import { NextRequest, NextResponse } from 'next/server';
import simpleGit from 'simple-git';
import { parseGitHubUrl, cloneRepo } from '@/lib/github';
import { analyzeRepo } from '@/lib/githubAnalyzer.server';
import { buildCodebaseIndex } from '@/lib/repoIndexer';
import { readCache, writeCache, getCacheKey, cleanupCache } from '@/lib/repoIndexCache';
import { v4 as uuid } from 'uuid';
import { getUserFromToken } from '@/lib/auth';
import { getGitHubToken } from '@/lib/github.auth';
import { rateLimit, getClientIp, verifySameOrigin } from '@/lib/security';

export async function POST(request: NextRequest) {
  // Cloning writes to disk and makes the server fetch a remote repository, so
  // it is never open to anonymous callers.
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const user = await getUserFromToken(request);
  const accessToken = await getGitHubToken(request);
  if (!user && !accessToken) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const ip = getClientIp(request);
  const rl = rateLimit(`clone:${user?.id ?? ip}`, { limit: 5, windowMs: 60_000 });
  if (!rl.ok) {
    return NextResponse.json(
      { error: 'Te veel clone-verzoeken, probeer het later opnieuw.' },
      { status: 429, headers: { 'Retry-After': Math.ceil(rl.retryAfterMs / 1000).toString() } },
    );
  }

  const body = await request.json();
  const { repoUrl, branch = 'main' } = body as { repoUrl: string; branch?: string };

  const parsed = parseGitHubUrl(repoUrl);
  if (!parsed) {
    return NextResponse.json({ error: 'Ongeldige GitHub URL' }, { status: 400 });
  }

  const projectId = uuid();

  try {
    // Clone over HTTPS with the caller's own token — private repos work only
    // when their token grants them.
    const clonePath = await cloneRepo(repoUrl, projectId, branch, accessToken ?? undefined);
    const repoContext = await analyzeRepo(clonePath);

    // Get commit SHA for cache
    let commitSha = '';
    try {
      const git = simpleGit(clonePath);
      commitSha = (await git.revparse(['HEAD'])).trim();
    } catch { /* fall through */ }

    // Check cache or build static index
    let codebaseIndex = null;
    if (commitSha) {
      const cacheKey = getCacheKey(parsed.owner, parsed.repo, branch, commitSha);
      codebaseIndex = await readCache(cacheKey);

      if (!codebaseIndex) {
        codebaseIndex = await buildCodebaseIndex(clonePath, {
          owner: parsed.owner,
          repo: parsed.repo,
          branch,
          commitSha,
        });
        await writeCache(cacheKey, codebaseIndex);
      }
    }

    // Cleanup old cache entries (fire and forget)
    cleanupCache().catch(() => {});

    return NextResponse.json({
      projectId,
      clonePath,
      owner: parsed.owner,
      repo: parsed.repo,
      branch,
      repoContext: {
        summary: repoContext.summary,
        techStack: repoContext.techStack,
        fileTree: repoContext.fileTree.slice(0, 500),
        readme: repoContext.readme?.slice(0, 3000) ?? null,
      },
      codebaseIndex,
    });
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : 'Clone mislukt';
    return NextResponse.json({ error: errMsg }, { status: 500 });
  }
}
