import { NextRequest, NextResponse } from 'next/server';
import { pushToMain } from '@/lib/github';
import { requireGitHubAccess, resolveClonePath } from '@/lib/github.auth';

export async function POST(request: NextRequest) {
  const access = await requireGitHubAccess(request, 'push-to-main', 10);
  if ('error' in access) return access.error;

  const body = await request.json();
  const { clonePath, commitMessage } = body as {
    clonePath: string;
    commitMessage: string;
  };

  if (!clonePath || !commitMessage) {
    return NextResponse.json(
      { error: 'Verplichte velden ontbreken: clonePath, commitMessage' },
      { status: 400 },
    );
  }

  const resolved = resolveClonePath(clonePath);
  if (!resolved) {
    return NextResponse.json({ error: 'Invalid clone path' }, { status: 400 });
  }

  try {
    // Pushed with the caller's own token, so this can only reach repositories
    // their GitHub account already has write access to.
    await pushToMain(resolved, commitMessage, access.token);
    return NextResponse.json({ success: true });
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : 'Push naar main mislukt';
    return NextResponse.json({ error: errMsg }, { status: 500 });
  }
}
