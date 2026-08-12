import { NextRequest, NextResponse } from 'next/server';
import { getUserFromToken } from '@/lib/auth';
import db from '@/lib/db';
import { encryptLegacyFields, encryptString } from '@/lib/crypto';
import { OAUTH_STATE_COOKIE, stateMatches } from '@/lib/oauthState';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code');
  const state = searchParams.get('state');

  if (!code || !state) {
    return NextResponse.redirect(new URL('/?github=error&reason=missing_params', request.url));
  }

  // CSRF: only continue when the state matches the one this browser was issued.
  if (!stateMatches(state, request.cookies.get(OAUTH_STATE_COOKIE)?.value)) {
    return NextResponse.redirect(new URL('/?github=error&reason=bad_state', request.url));
  }

  const clientId = process.env.GITHUB_CLIENT_ID;
  const clientSecret = process.env.GITHUB_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    return NextResponse.redirect(new URL('/?github=error&reason=not_configured', request.url));
  }

  // Exchange code for access token
  let accessToken: string;
  let expiresAt: Date;

  try {
    const tokenResponse = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        code,
      }),
    });

    const tokenData = await tokenResponse.json();

    if (tokenData.error || !tokenData.access_token) {
      // Log the error code only — the response body can carry a token.
      console.error('GitHub token exchange failed:', tokenData?.error ?? 'no access_token');
      return NextResponse.redirect(new URL('/?github=error&reason=token_exchange', request.url));
    }

    accessToken = tokenData.access_token;
    // GitHub tokens don't expire by default; set a long expiry
    expiresAt = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);
  } catch (err) {
    console.error('GitHub OAuth callback error:', err);
    return NextResponse.redirect(new URL('/?github=error&reason=fetch_failed', request.url));
  }

  // Check if user is logged in via Bearer token
  const user = await getUserFromToken(request);

  const baseUrl = process.env.NEXTAUTH_URL || `${request.nextUrl.protocol}//${request.nextUrl.host}`;

  if (user) {
    // Encrypt and store in DB for logged-in users (CBC + iv schema preserved).
    const { encrypted: accessTokenEnc, iv } = encryptLegacyFields(accessToken);

    await db.userOAuthToken.upsert({
      where: { userId_provider: { userId: user.id, provider: 'github' } },
      create: {
        userId: user.id,
        provider: 'github',
        accessTokenEnc,
        refreshTokenEnc: '',
        iv,
        expiresAt,
      },
      update: {
        accessTokenEnc,
        refreshTokenEnc: '',
        iv,
        expiresAt,
      },
    });

    const okResponse = NextResponse.redirect(new URL('/?github=connected', baseUrl));
    okResponse.cookies.delete(OAUTH_STATE_COOKIE);
    return okResponse;
  } else {
    // Store encrypted token in httpOnly cookie for guests (8 hour expiry).
    const response = NextResponse.redirect(new URL('/?github=connected', baseUrl));
    const enc = encryptString(accessToken);
    response.cookies.set('github_token', enc, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 8 * 60 * 60,
      path: '/',
    });
    response.cookies.delete(OAUTH_STATE_COOKIE);
    return response;
  }
}
