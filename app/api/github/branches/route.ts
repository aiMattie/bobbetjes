import { NextRequest, NextResponse } from 'next/server';
import { requireGitHubAccess } from '@/lib/github.auth';
import { GH_NAME } from '@/lib/github';

export async function GET(request: NextRequest) {
  const access = await requireGitHubAccess(request, 'repo-branches', 30);
  if ('error' in access) return access.error;

  const owner = request.nextUrl.searchParams.get('owner');
  const repo = request.nextUrl.searchParams.get('repo');

  if (!owner || !repo || !GH_NAME.test(owner) || !GH_NAME.test(repo)) {
    return NextResponse.json({ error: 'owner and repo required' }, { status: 400 });
  }

  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    Authorization: `Bearer ${access.token}`,
  };

  try {
    const branchesRes = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/branches?per_page=100`,
      { headers },
    );

    if (!branchesRes.ok) {
      return NextResponse.json({ error: `GitHub API error: ${branchesRes.status}` }, { status: branchesRes.status });
    }

    const branchesData = await branchesRes.json() as { name: string }[];
    const branches = branchesData.map(b => b.name);

    const repoRes = await fetch(`https://api.github.com/repos/${owner}/${repo}`, { headers });
    let defaultBranch = 'main';
    if (repoRes.ok) {
      const repoData = await repoRes.json() as { default_branch: string };
      defaultBranch = repoData.default_branch;
    }

    return NextResponse.json({ branches, defaultBranch });
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : 'Branches ophalen mislukt';
    return NextResponse.json({ error: errMsg }, { status: 500 });
  }
}
