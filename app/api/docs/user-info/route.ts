import { NextRequest, NextResponse } from 'next/server';
import { resolveUserFolder, SESSION_COOKIE } from '@/lib/resolveUserFolder';
import { writeUserInfo } from '@/lib/docsStorage';
import { getClientIp, rateLimit, verifySameOrigin } from '@/lib/security';

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  const rl = rateLimit(`docs-user-info:${getClientIp(request)}`, { limit: 20, windowMs: 60_000 });
  if (!rl.ok) {
    return NextResponse.json({ error: 'Te veel verzoeken' }, { status: 429 });
  }

  try {
    const { folder, newSessionId, authMode } = await resolveUserFolder(request);

    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
      || request.headers.get('x-real-ip')
      || 'unknown';
    const userAgent = request.headers.get('user-agent') || 'unknown';

    await writeUserInfo(undefined, folder, { ip, userAgent, authMode });

    const response = NextResponse.json({ ok: true });

    if (newSessionId) {
      response.cookies.set(SESSION_COOKIE, newSessionId, {
        httpOnly: true,
        sameSite: 'lax',
        maxAge: 365 * 24 * 60 * 60,
        path: '/',
      });
    }

    return response;
  } catch (error) {
    console.error('Docs user-info error:', error);
    return NextResponse.json({ error: 'Er is iets misgegaan' }, { status: 500 });
  }
}
