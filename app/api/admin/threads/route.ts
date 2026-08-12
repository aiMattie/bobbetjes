import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { requireAdminSecret } from '@/lib/adminAuth';

export async function GET(request: NextRequest) {
  const denied = requireAdminSecret(request);
  if (denied) return denied;

  const { searchParams } = new URL(request.url);
  const projectId = searchParams.get('projectId');
  const channel = searchParams.get('channel');
  const status = searchParams.get('status');
  const limit = Math.min(parseInt(searchParams.get('limit') || '50'), 100);
  const offset = parseInt(searchParams.get('offset') || '0');

  const where: Record<string, unknown> = {};
  if (projectId) where.projectId = projectId;
  if (channel) where.channel = channel;
  if (status) where.status = status;

  const [threads, total] = await Promise.all([
    db.conversationThread.findMany({
      where: where as never,
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: offset,
      include: {
        summary: true,
        _count: { select: { messages: true } },
      },
    }),
    db.conversationThread.count({ where: where as never }),
  ]);

  return NextResponse.json({ threads, total, limit, offset });
}
