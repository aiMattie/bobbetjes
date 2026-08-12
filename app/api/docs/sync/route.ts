import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { resolveUserFolder, SESSION_COOKIE } from '@/lib/resolveUserFolder';
import { writeProjectDoc } from '@/lib/docsStorage';
import { getClientIp, rateLimit, verifySameOrigin } from '@/lib/security';

const syncSchema = z.object({
  projectSlug: z.string().min(1).max(300),
  department: z.string().min(1).max(50),
  content: z.string(),
});

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  const rl = rateLimit(`docs-sync:${getClientIp(request)}`, { limit: 60, windowMs: 60_000 });
  if (!rl.ok) {
    return NextResponse.json({ error: 'Te veel verzoeken' }, { status: 429 });
  }

  try {
    const { folder, newSessionId, authMode } = await resolveUserFolder(request);

    const body = await request.json();
    const parsed = syncSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Ongeldige invoer', details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const { projectSlug, department, content } = parsed.data;

    await writeProjectDoc(undefined, folder, projectSlug, department, content);

    const response = NextResponse.json({ ok: true, folder, projectSlug, department });

    // Set session cookie for new guest users
    if (newSessionId) {
      response.cookies.set(SESSION_COOKIE, newSessionId, {
        httpOnly: true,
        sameSite: 'lax',
        maxAge: 365 * 24 * 60 * 60, // 1 year
        path: '/',
      });
    }

    return response;
  } catch (error) {
    console.error('Docs sync error:', error);
    return NextResponse.json({ error: 'Er is iets misgegaan' }, { status: 500 });
  }
}
