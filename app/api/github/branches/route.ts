import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const owner = request.nextUrl.searchParams.get('owner');
  const repo = request.nextUrl.searchParams.get('repo');

  if (!owner || !repo) {
    return NextResponse.json({ error: 'owner and repo required' }, { status: 400 });
  }

  // Use env token for GitHub API calls (branch listing, PR creation)
  const token = process.env.GITHUB_TOKEN ?? null;

  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (token) headers.Authorization = `Bearer ${token}`;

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
