import { NextRequest, NextResponse } from 'next/server';
import { commitAndPushToBranch } from '@/lib/github';
import { requireGitHubAccess, resolveClonePath } from '@/lib/github.auth';

export async function POST(request: NextRequest) {
  const access = await requireGitHubAccess(request, 'push-feedback', 20);
  if ('error' in access) return access.error;

  const body = await request.json();
  const { clonePath, branchName, summary } = body as { clonePath: string; branchName: string; summary: string };

  if (!clonePath || !branchName) {
    return NextResponse.json({ error: 'clonePath and branchName required' }, { status: 400 });
  }

  const resolved = resolveClonePath(clonePath);
  if (!resolved) {
    return NextResponse.json({ error: 'Invalid clone path' }, { status: 400 });
  }

  if (!/^[A-Za-z0-9._\/-]{1,255}$/.test(branchName) || branchName.includes('..')) {
    return NextResponse.json({ error: 'Invalid branch name' }, { status: 400 });
  }

  try {
    await commitAndPushToBranch(
      resolved,
      branchName,
      `feedback: ${summary}\n\nGegenereerd door Bobbetjes B.V. \u2605`,
      access.token,
    );

    return NextResponse.json({ ok: true, summary });
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : 'Push mislukt';
    return NextResponse.json({ error: errMsg }, { status: 500 });
  }
}
