import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { requireAdminSecret } from '@/lib/adminAuth';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const denied = requireAdminSecret(request);
  if (denied) return denied;

  const { id } = await params;
  const verbose = new URL(request.url).searchParams.get('verbose') === 'true';

  const thread = await db.conversationThread.findUnique({
    where: { id },
    include: {
      messages: {
        orderBy: { sequence: 'asc' },
        ...(verbose ? {} : {
          select: {
            id: true,
            sequence: true,
            role: true,
            sender: true,
            type: true,
            content: true,
            llmProvider: true,
            llmModel: true,
            tokensInput: true,
            tokensOutput: true,
            cost: true,
            durationMs: true,
            metadata: true,
            createdAt: true,
          },
        }),
      },
      summary: true,
    },
  });

  if (!thread) {
    return NextResponse.json({ error: 'Thread not found' }, { status: 404 });
  }

  return NextResponse.json(thread);
}
