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

  const threads = await db.conversationThread.findMany({
    where: { projectId: id },
    orderBy: { createdAt: 'asc' },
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
    },
  });

  const masterThread = threads.find((t) => !t.parentThreadId);
  const summary = masterThread
    ? await db.conversationSummary.findUnique({ where: { threadId: masterThread.id } })
    : null;

  return NextResponse.json({
    projectId: id,
    summary,
    threads: threads.map((t) => ({
      id: t.id,
      channel: t.channel,
      title: t.title,
      status: t.status,
      messageCount: t.messages.length,
      messages: t.messages,
    })),
  });
}
