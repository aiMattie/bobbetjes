import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const owner = request.nextUrl.searchParams.get('owner');
  const repo = request.nextUrl.searchParams.get('repo');
  const pr = request.nextUrl.searchParams.get('pr');

  if (!owner || !repo || !pr) {
    return NextResponse.json({ error: 'owner, repo, and pr required' }, { status: 400 });
  }

  const token = process.env.GITHUB_TOKEN ?? null;
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  try {
    const res = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/pulls/${pr}`,
      { headers },
    );

    if (!res.ok) {
      return NextResponse.json({ error: `GitHub API error: ${res.status}` }, { status: res.status });
    }

    const data = await res.json() as {
      state: string;
      merged: boolean;
      mergeable: boolean | null;
      html_url: string;
    };

    let status: string;
    if (data.state === 'closed' && data.merged) status = 'merged';
    else if (data.state === 'closed') status = 'closed';
    else status = 'open';

    return NextResponse.json({ status, mergeable: data.mergeable, url: data.html_url });
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : 'PR status ophalen mislukt';
    return NextResponse.json({ error: errMsg }, { status: 500 });
  }
}
