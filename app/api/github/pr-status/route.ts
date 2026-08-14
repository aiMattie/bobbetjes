import { NextRequest, NextResponse } from 'next/server';
import { requireGitHubAccess } from '@/lib/github.auth';
import { GH_NAME } from '@/lib/github';

const PR_NUMBER_RE = /^[0-9]{1,10}$/;

export async function GET(request: NextRequest) {
  const access = await requireGitHubAccess(request, 'repo-pr-status', 30);
  if ('error' in access) return access.error;

  const owner = request.nextUrl.searchParams.get('owner');
  const repo = request.nextUrl.searchParams.get('repo');
  const pr = request.nextUrl.searchParams.get('pr');

  if (
    !owner || !repo || !pr ||
    !GH_NAME.test(owner) || !GH_NAME.test(repo) || !PR_NUMBER_RE.test(pr)
  ) {
    return NextResponse.json({ error: 'owner, repo, and pr required' }, { status: 400 });
  }

  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    Authorization: `Bearer ${access.token}`,
  };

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
