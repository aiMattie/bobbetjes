import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { requireAdminSecret } from '@/lib/adminAuth';

export async function GET(request: NextRequest) {
  const denied = requireAdminSecret(request);
  if (denied) return denied;

  const [totalThreads, totalMessages, costAgg] = await Promise.all([
    db.conversationThread.count(),
    db.conversationMessage.count(),
    db.conversationMessage.aggregate({
      _sum: {
        tokensInput: true,
        tokensOutput: true,
        cost: true,
        durationMs: true,
      },
    }),
  ]);

  const byProvider = await db.conversationMessage.groupBy({
    by: ['llmProvider'],
    where: { llmProvider: { not: null } },
    _sum: { tokensInput: true, tokensOutput: true, cost: true },
    _count: true,
  });

  return NextResponse.json({
    totalThreads,
    totalMessages,
    totalTokensInput: costAgg._sum.tokensInput ?? 0,
    totalTokensOutput: costAgg._sum.tokensOutput ?? 0,
    totalCost: costAgg._sum.cost ?? 0,
    totalDurationMs: costAgg._sum.durationMs ?? 0,
    byProvider: byProvider.map((p) => ({
      provider: p.llmProvider,
      messages: p._count,
      tokensInput: p._sum.tokensInput ?? 0,
      tokensOutput: p._sum.tokensOutput ?? 0,
      cost: p._sum.cost ?? 0,
    })),
  });
}
