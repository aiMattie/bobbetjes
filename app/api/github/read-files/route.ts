import { NextRequest, NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import { getUserFromToken } from '@/lib/auth';
import { getGitHubTokenFromCookie } from '@/lib/github.auth';
import {
  assertClonePathAllowed,
  safeJoin,
  rateLimit,
  getClientIp,
} from '@/lib/security';

const MAX_FILE_BYTES = 1_000_000;

export async function POST(request: NextRequest) {
  const user = await getUserFromToken(request);
  const hasGuestGithub = !!getGitHubTokenFromCookie(
    request.cookies.get('github_token')?.value,
  );
  if (!user && !hasGuestGithub) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const ip = getClientIp(request);
  const rl = rateLimit(`read-files:${user?.id ?? ip}`, { limit: 120, windowMs: 60_000 });
  if (!rl.ok) {
    return NextResponse.json({ error: 'Te veel verzoeken' }, { status: 429 });
  }

  const body = await request.json();
  const { clonePath, files } = body as { clonePath: string; files: string[] };

  if (!clonePath || !files?.length) {
    return NextResponse.json({ error: 'clonePath and files required' }, { status: 400 });
  }

  let resolvedClonePath: string;
  try {
    resolvedClonePath = assertClonePathAllowed(clonePath);
  } catch {
    return NextResponse.json({ error: 'Invalid clone path' }, { status: 400 });
  }

  const result: { path: string; content: string }[] = [];

  for (const filePath of files.slice(0, 20)) {
    let absPath: string;
    try {
      absPath = safeJoin(resolvedClonePath, filePath);
    } catch {
      continue;
    }
    try {
      const stat = await fs.stat(absPath);
      if (!stat.isFile() || stat.size > MAX_FILE_BYTES) continue;
      const content = await fs.readFile(absPath, 'utf-8');
      result.push({ path: filePath, content });
    } catch {
      /* skip missing */
    }
  }

  return NextResponse.json({ files: result });
}
