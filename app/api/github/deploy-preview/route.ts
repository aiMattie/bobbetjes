import { NextRequest, NextResponse } from 'next/server';
import { requireGitHubAccess } from '@/lib/github.auth';
import { GH_NAME } from '@/lib/github';

const SHA_RE = /^[0-9a-f]{7,40}$/i;

export async function GET(request: NextRequest) {
  const access = await requireGitHubAccess(request, 'repo-deploy-preview', 30);
  if ('error' in access) return access.error;

  const owner = request.nextUrl.searchParams.get('owner');
  const repo = request.nextUrl.searchParams.get('repo');
  const sha = request.nextUrl.searchParams.get('sha');

  if (
    !owner || !repo || !sha ||
    !GH_NAME.test(owner) || !GH_NAME.test(repo) || !SHA_RE.test(sha)
  ) {
    return NextResponse.json({ error: 'owner, repo, and sha required' }, { status: 400 });
  }

  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    Authorization: `Bearer ${access.token}`,
  };

  try {
    const deploymentsRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/deployments?sha=${sha}&per_page=5`, { headers });
    if (!deploymentsRes.ok) return NextResponse.json({ previewUrl: null, state: 'not_found' });

    const deployments = await deploymentsRes.json() as { id: number }[];
    if (deployments.length === 0) return NextResponse.json({ previewUrl: null, state: 'not_found' });

    for (const deployment of deployments) {
      const statusesRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/deployments/${deployment.id}/statuses?per_page=1`, { headers });
      if (!statusesRes.ok) continue;

      const statuses = await statusesRes.json() as { state: string; environment_url?: string; target_url?: string }[];
      if (statuses.length === 0) continue;

      const latest = statuses[0];
      const previewUrl = latest.environment_url || latest.target_url || null;

      if (latest.state === 'success' && previewUrl) return NextResponse.json({ previewUrl, state: 'ready' });
      if (latest.state === 'pending' || latest.state === 'in_progress') return NextResponse.json({ previewUrl: null, state: 'pending' });
    }

    return NextResponse.json({ previewUrl: null, state: 'not_found' });
  } catch {
    return NextResponse.json({ previewUrl: null, state: 'not_found' });
  }
}
