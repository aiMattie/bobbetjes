import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { requireSuperAdmin } from '@/lib/adminAuth';

export async function GET(request: NextRequest) {
  const auth = await requireSuperAdmin(request);
  if ('error' in auth) return auth.error;

  const { searchParams } = new URL(request.url);
  const provider = searchParams.get('provider');
  const page = Math.max(1, parseInt(searchParams.get('page') || '1'));
  const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '50')));

  const where = provider ? { provider } : {};

  const [keys, total] = await Promise.all([
    db.llmApiKey.findMany({
      where,
      orderBy: { lastUsedAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        _count: { select: { logs: true } },
      },
    }),
    db.llmApiKey.count({ where }),
  ]);

  return NextResponse.json({
    keys,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
}
