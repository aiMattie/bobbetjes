import { NextRequest, NextResponse } from 'next/server';
import simpleGit from 'simple-git';
import { unlink } from 'fs/promises';
import { requireGitHubAccess, resolveClonePath } from '@/lib/github.auth';
import { safeJoin } from '@/lib/security';

export async function POST(request: NextRequest) {
  const access = await requireGitHubAccess(request, 'revert-files', 60);
  if ('error' in access) return access.error;

  const body = await request.json();
  const { clonePath, files } = body as { clonePath: string; files: string[] };

  if (!clonePath || !files?.length) {
    return NextResponse.json({ error: 'clonePath and files required' }, { status: 400 });
  }

  // A prefix comparison would also accept '/tmp/bobbetjes-repos-evil'; resolve
  // the path properly instead.
  const resolved = resolveClonePath(clonePath);
  if (!resolved) {
    return NextResponse.json({ error: 'Invalid clone path' }, { status: 400 });
  }

  try {
    const git = simpleGit(resolved);
    for (const file of files) {
      // Both branches take a caller-supplied path: '--' stops git from reading
      // it as a flag, and safeJoin keeps the unlink inside the clone.
      let target: string;
      try {
        target = safeJoin(resolved, file);
      } catch {
        continue;
      }
      try {
        await git.checkout(['--', file]);
      } catch {
        try { await unlink(target); } catch { /* skip */ }
      }
    }
    return NextResponse.json({ ok: true, reverted: files.length });
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : 'Revert mislukt';
    return NextResponse.json({ error: errMsg }, { status: 500 });
  }
}
