import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const owner = request.nextUrl.searchParams.get('owner');
  const repo = request.nextUrl.searchParams.get('repo');
  const sha = request.nextUrl.searchParams.get('sha');

  if (!owner || !repo || !sha) {
    return NextResponse.json({ error: 'owner, repo, and sha required' }, { status: 400 });
  }

  const token = process.env.GITHUB_TOKEN ?? null;
  const headers: Record<string, string> = { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
  if (token) headers.Authorization = `Bearer ${token}`;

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
