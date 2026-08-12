import { NextRequest, NextResponse } from 'next/server';
import { resolveUserFolder, SESSION_COOKIE } from '@/lib/resolveUserFolder';
import { readProjectDocs } from '@/lib/docsStorage';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await params;
    const { folder, newSessionId } = await resolveUserFolder(request);
    const docs = await readProjectDocs(undefined, folder, slug);

    const response = NextResponse.json(docs);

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
    console.error('Docs project read error:', error);
    return NextResponse.json({ error: 'Er is iets misgegaan' }, { status: 500 });
  }
}
