import { NextRequest, NextResponse } from 'next/server';
import simpleGit from 'simple-git';
import { buildCodebaseIndex } from '@/lib/repoIndexer';
import { readCache, writeCache, getCacheKey } from '@/lib/repoIndexCache';
import { enrichIndex } from '@/lib/repoIndexEnricher';
import { analyzeRepo } from '@/lib/githubAnalyzer.server';
import type { LLMProvider } from '@/lib/types';
import { requireGitHubAccess, resolveClonePath } from '@/lib/github.auth';

export async function GET(request: NextRequest) {
  const access = await requireGitHubAccess(request, 'repo-index', 30);
  if ('error' in access) return access.error;

  const clonePath = request.nextUrl.searchParams.get('clonePath');

  if (!clonePath) {
    return NextResponse.json({ error: 'clonePath is vereist' }, { status: 400 });
  }

  // Indexing shells out to git and reads the tree, so the path must be inside
  // CLONE_DIR rather than anywhere the caller names.
  const resolved = resolveClonePath(clonePath);
  if (!resolved) {
    return NextResponse.json({ error: 'Invalid clone path' }, { status: 400 });
  }

  let commitSha = '';
  try {
    const git = simpleGit(resolved);
    commitSha = (await git.revparse(['HEAD'])).trim();
  } catch {
    return NextResponse.json({ error: 'Kan git SHA niet lezen' }, { status: 500 });
  }

  const owner = request.nextUrl.searchParams.get('owner') ?? '';
  const repo = request.nextUrl.searchParams.get('repo') ?? '';
  const branch = request.nextUrl.searchParams.get('branch') ?? 'main';

  const cacheKey = getCacheKey(owner, repo, branch, commitSha);
  const cached = await readCache(cacheKey);

  if (cached) {
    return NextResponse.json({ index: cached });
  }

  return NextResponse.json({ index: null, enrichmentStatus: 'none' });
}

export async function POST(request: NextRequest) {
  const access = await requireGitHubAccess(request, 'repo-index', 10);
  if ('error' in access) return access.error;

  const body = await request.json();
  const { clonePath, owner, repo, branch, provider } = body as {
    clonePath: string;
    owner: string;
    repo: string;
    branch: string;
    provider?: LLMProvider;
  };

  if (!clonePath || !owner || !repo) {
    return NextResponse.json({ error: 'clonePath, owner, repo zijn vereist' }, { status: 400 });
  }

  const resolved = resolveClonePath(clonePath);
  if (!resolved) {
    return NextResponse.json({ error: 'Invalid clone path' }, { status: 400 });
  }

  let commitSha = '';
  try {
    const git = simpleGit(resolved);
    commitSha = (await git.revparse(['HEAD'])).trim();
  } catch {
    return NextResponse.json({ error: 'Kan git SHA niet lezen' }, { status: 500 });
  }

  const cacheKey = getCacheKey(owner, repo, branch, commitSha);

  const cached = await readCache(cacheKey);
  if (cached && cached.meta.enrichmentStatus === 'complete') {
    return NextResponse.json({ index: cached });
  }

  const index = await buildCodebaseIndex(resolved, { owner, repo, branch, commitSha });
  await writeCache(cacheKey, index);

  const repoContext = await analyzeRepo(resolved);

  // Fire background enrichment (don't await)
  if (provider) {
    enrichIndex(index, repoContext.techStack, provider)
      .catch(err => console.error('Background enrichment failed:', err));
  }

  return NextResponse.json({ index });
}
