import { NextRequest, NextResponse } from 'next/server';
import { resolveUserFolder, SESSION_COOKIE } from '@/lib/resolveUserFolder';
import { listUserProjects } from '@/lib/docsStorage';

export async function GET(request: NextRequest) {
  try {
    const { folder, newSessionId } = await resolveUserFolder(request);
    const projects = await listUserProjects(undefined, folder);

    const response = NextResponse.json({ projects });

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
    console.error('Docs projects list error:', error);
    return NextResponse.json({ error: 'Er is iets misgegaan' }, { status: 500 });
  }
}
