import { NextRequest, NextResponse } from 'next/server';
import { writeFile, unlink, mkdir } from 'fs/promises';
import { dirname } from 'path';
import type { GitHubFileChange } from '@/lib/types';
import { getUserFromToken } from '@/lib/auth';
import { getGitHubTokenFromCookie } from '@/lib/github.auth';
import {
  assertClonePathAllowed,
  safeJoin,
  rateLimit,
  getClientIp,
  verifySameOrigin,
} from '@/lib/security';

export async function POST(request: NextRequest): Promise<NextResponse> {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const user = await getUserFromToken(request);
  const hasGuestGithub = !!getGitHubTokenFromCookie(
    request.cookies.get('github_token')?.value,
  );
  if (!user && !hasGuestGithub) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const ip = getClientIp(request);
  const rl = rateLimit(`write-files:${user?.id ?? ip}`, { limit: 60, windowMs: 60_000 });
  if (!rl.ok) {
    return NextResponse.json({ error: 'Te veel verzoeken' }, { status: 429 });
  }

  const body = (await request.json()) as { clonePath: string; changes: GitHubFileChange[] };
  const { clonePath, changes } = body;

  if (!clonePath || !Array.isArray(changes)) {
    return NextResponse.json({ error: 'clonePath and changes required' }, { status: 400 });
  }

  let resolvedClonePath: string;
  try {
    resolvedClonePath = assertClonePathAllowed(clonePath);
  } catch {
    return NextResponse.json({ error: 'Invalid clone path' }, { status: 400 });
  }

  const results: { path: string; action: string; ok: boolean; error?: string }[] = [];

  for (const change of changes) {
    let filePath: string;
    try {
      filePath = safeJoin(resolvedClonePath, change.filePath);
    } catch {
      results.push({
        path: change.filePath,
        action: change.action,
        ok: false,
        error: 'Invalid file path',
      });
      continue;
    }

    if (/(^|\/)\.git(\/|$)/.test(change.filePath)) {
      results.push({
        path: change.filePath,
        action: change.action,
        ok: false,
        error: '.git writes forbidden',
      });
      continue;
    }

    try {
      if (change.action === 'delete') {
        await unlink(filePath);
      } else {
        await mkdir(dirname(filePath), { recursive: true });
        await writeFile(filePath, change.content ?? '', 'utf-8');
      }
      results.push({ path: change.filePath, action: change.action, ok: true });
    } catch (err) {
      results.push({
        path: change.filePath,
        action: change.action,
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  return NextResponse.json({ results });
}
