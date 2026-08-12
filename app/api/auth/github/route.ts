import { NextRequest, NextResponse } from 'next/server';
import { randomBytes } from 'crypto';
import { OAUTH_STATE_COOKIE, OAUTH_STATE_MAX_AGE_S } from '@/lib/oauthState';

export async function GET(request: NextRequest) {
  const clientId = process.env.GITHUB_CLIENT_ID;
  const baseUrl = process.env.NEXTAUTH_URL || process.env.NEXT_PUBLIC_BASE_URL;
  if (!clientId || !baseUrl) {
    return NextResponse.json({ error: 'GitHub OAuth not configured' }, { status: 500 });
  }

  const state = randomBytes(32).toString('hex');
  const redirectUri = `${baseUrl.replace(/\/+$/, '')}/api/auth/github/callback`;

  const authUrl = new URL('https://github.com/login/oauth/authorize');
  authUrl.searchParams.set('client_id', clientId);
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('scope', 'repo read:user');
  authUrl.searchParams.set('state', state);

  const response = NextResponse.json({ url: authUrl.toString() });

  // The state is kept server-side in an httpOnly cookie and compared on the
  // callback. Handing it to the caller alone proves nothing: without this
  // binding, an attacker can finish an OAuth dance in a victim's browser and
  // attach their own GitHub token to the victim's session.
  response.cookies.set(OAUTH_STATE_COOKIE, state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: OAUTH_STATE_MAX_AGE_S,
  });

  return response;
}
