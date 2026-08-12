import { NextRequest, NextResponse } from 'next/server';

export async function GET(_request: NextRequest) {
  const accessToken = process.env.GITHUB_TOKEN;
  if (!accessToken) {
    return NextResponse.json(
      { error: 'GITHUB_TOKEN niet geconfigureerd' },
      { status: 500 },
    );
  }

  try {
    // Fetch user info (for personal account option)
    const userRes = await fetch('https://api.github.com/user', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
      },
    });

    if (!userRes.ok) {
      throw new Error(`GitHub user API error ${userRes.status}`);
    }

    const user = await userRes.json() as { login: string; avatar_url: string };

    // Fetch orgs
    const orgsRes = await fetch('https://api.github.com/user/orgs', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
      },
    });

    if (!orgsRes.ok) {
      throw new Error(`GitHub orgs API error ${orgsRes.status}`);
    }

    const orgs = await orgsRes.json() as Array<{ login: string; avatar_url: string }>;

    return NextResponse.json({
      user: { login: user.login, avatar_url: user.avatar_url },
      orgs: orgs.map((o) => ({ login: o.login, avatar_url: o.avatar_url })),
    });
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : 'Organisaties ophalen mislukt';
    return NextResponse.json({ error: errMsg }, { status: 500 });
  }
}
