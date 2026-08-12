import { NextRequest, NextResponse } from 'next/server';
import { Prisma } from '@/app/generated/prisma/client';
import db from '@/lib/db';
import { calculateCost } from '@/lib/llmPricing';
import { getClientIp, rateLimit, verifySameOrigin } from '@/lib/security';

interface CreateThreadBody {
  action: 'createThread';
  channel: string;
  title: string;
  projectId?: string;
  parentThreadId?: string;
  metadata?: Record<string, unknown>;
}

interface LinkThreadsBody {
  action: 'linkThreads';
  threadIds: string[];
  projectId: string;
}

interface LogMessageBody {
  action: 'logMessage';
  threadId: string;
  role: string;
  type: string;
  sender: string;
  content: string;
  parentMessageId?: string;
  llmRequest?: Record<string, unknown>;
  llmResponse?: string;
  llmProvider?: string;
  llmModel?: string;
  tokensInput?: number;
  tokensOutput?: number;
  durationMs?: number;
  metadata?: Record<string, unknown>;
}

interface CloseThreadBody {
  action: 'closeThread';
  threadId: string;
  status?: 'completed' | 'error';
}

type RequestBody = CreateThreadBody | LinkThreadsBody | LogMessageBody | CloseThreadBody;

export async function POST(request: NextRequest) {
  // Guest sessions write here without an account, so the only thing standing
  // between this table and an anonymous writer is origin plus a rate limit.
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  const rl = rateLimit(`conv-log:${getClientIp(request)}`, { limit: 120, windowMs: 60_000 });
  if (!rl.ok) {
    return NextResponse.json({ error: 'Te veel verzoeken' }, { status: 429 });
  }

  try {
    const body = (await request.json()) as RequestBody;

    switch (body.action) {
      case 'createThread': {
        const thread = await db.conversationThread.create({
          data: {
            channel: body.channel as never,
            title: body.title,
            projectId: body.projectId ?? null,
            parentThreadId: body.parentThreadId ?? null,
            metadata: body.metadata ? (body.metadata as Prisma.InputJsonValue) : undefined,
          },
        });
        return NextResponse.json({ id: thread.id });
      }

      case 'linkThreads': {
        await db.conversationThread.updateMany({
          where: { id: { in: body.threadIds } },
          data: { projectId: body.projectId },
        });
        return NextResponse.json({ ok: true });
      }

      case 'logMessage': {
        // Get next sequence number for this thread
        const lastMsg = await db.conversationMessage.findFirst({
          where: { threadId: body.threadId },
          orderBy: { sequence: 'desc' },
          select: { sequence: true },
        });
        const sequence = (lastMsg?.sequence ?? 0) + 1;

        const cost = body.llmModel
          ? calculateCost(body.llmModel, body.tokensInput ?? 0, body.tokensOutput ?? 0)
          : 0;

        const message = await db.conversationMessage.create({
          data: {
            threadId: body.threadId,
            parentMessageId: body.parentMessageId ?? null,
            sequence,
            role: body.role as never,
            sender: body.sender,
            type: body.type as never,
            content: body.content,
            llmRequest: body.llmRequest ? (body.llmRequest as Prisma.InputJsonValue) : undefined,
            llmResponse: body.llmResponse ?? null,
            llmProvider: body.llmProvider ?? null,
            llmModel: body.llmModel ?? null,
            tokensInput: body.tokensInput ?? 0,
            tokensOutput: body.tokensOutput ?? 0,
            cost,
            durationMs: body.durationMs ?? 0,
            metadata: body.metadata ? (body.metadata as Prisma.InputJsonValue) : undefined,
          },
        });

        // Update summary (fire-and-forget)
        updateSummary(body.threadId, body.tokensInput ?? 0, body.tokensOutput ?? 0, cost, body.durationMs ?? 0).catch(() => {});

        return NextResponse.json({ id: message.id, sequence });
      }

      case 'closeThread': {
        await db.conversationThread.update({
          where: { id: body.threadId },
          data: { status: (body.status ?? 'completed') as never },
        });
        return NextResponse.json({ ok: true });
      }

      default:
        return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('Conversation log error:', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

async function updateSummary(
  threadId: string,
  tokensInput: number,
  tokensOutput: number,
  cost: number,
  durationMs: number,
) {
  // Find the master thread (walk up parentThreadId)
  const thread = await db.conversationThread.findUnique({
    where: { id: threadId },
    select: { id: true, parentThreadId: true, channel: true },
  });
  if (!thread) return;

  const masterThreadId = thread.parentThreadId ?? thread.id;

  await db.conversationSummary.upsert({
    where: { threadId: masterThreadId },
    create: {
      threadId: masterThreadId,
      totalMessages: 1,
      totalTokensInput: tokensInput,
      totalTokensOutput: tokensOutput,
      totalCost: cost,
      totalDurationMs: durationMs,
      departmentBreakdown: { [thread.channel]: { messages: 1, tokensInput, tokensOutput, cost } },
    },
    update: {
      totalMessages: { increment: 1 },
      totalTokensInput: { increment: tokensInput },
      totalTokensOutput: { increment: tokensOutput },
      totalCost: { increment: cost },
      totalDurationMs: { increment: durationMs },
    },
  });
}
