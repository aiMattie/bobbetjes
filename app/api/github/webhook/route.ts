import { NextRequest, NextResponse } from 'next/server';
import { createHmac, timingSafeEqual } from 'crypto';

function verifySignature(secret: string, payload: string, signature: string | null): boolean {
  if (!signature) return false;
  const expected = 'sha256=' + createHmac('sha256', secret).update(payload).digest('hex');
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export async function POST(request: NextRequest) {
  const secret = process.env.GITHUB_WEBHOOK_SECRET;
  if (!secret) {
    console.error('[github/webhook] GITHUB_WEBHOOK_SECRET not configured');
    return NextResponse.json({ error: 'Webhook not configured' }, { status: 503 });
  }

  const rawBody = await request.text();
  const signature = request.headers.get('x-hub-signature-256');
  const event = request.headers.get('x-github-event');

  if (!verifySignature(secret, rawBody, signature)) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
  }

  if (event !== 'pull_request') {
    return NextResponse.json({ ok: true, skipped: true });
  }

  const payload = JSON.parse(rawBody) as {
    action: string;
    number: number;
    pull_request: { merged: boolean; html_url: string };
    repository: { owner: { login: string }; name: string };
  };

  const { action, number, pull_request, repository } = payload;
  const owner = repository.owner.login;
  const repo = repository.name;

  let prStatus: string | null = null;
  if (action === 'closed' && pull_request.merged) prStatus = 'merged';
  else if (action === 'closed' && !pull_request.merged) prStatus = 'closed';
  else if (action === 'reopened') prStatus = 'open';

  if (!prStatus) {
    return NextResponse.json({ ok: true, skipped: true });
  }

  try {
    const { default: db } = await import('@/lib/db');
    const project = await db.project.findFirst({
      where: { githubOwner: owner, githubRepo: repo, prNumber: number },
    });

    if (project) {
      await db.project.update({
        where: { id: project.id },
        data: {
          prStatus,
          ...(prStatus === 'merged' ? { status: 'completed' } : {}),
          ...(prStatus === 'closed' ? { status: 'cancelled' } : {}),
        },
      });
    }

    return NextResponse.json({ ok: true, prStatus, projectId: project?.id });
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : 'Webhook verwerking mislukt';
    return NextResponse.json({ error: errMsg }, { status: 500 });
  }
}
