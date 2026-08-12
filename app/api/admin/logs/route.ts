import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { requireSuperAdmin } from '@/lib/adminAuth';

export async function GET(request: NextRequest) {
  const auth = await requireSuperAdmin(request);
  if ('error' in auth) return auth.error;

  const { searchParams } = new URL(request.url);
  const apiKeyId = searchParams.get('apiKeyId');
  const provider = searchParams.get('provider');
  const errorsOnly = searchParams.get('errorsOnly') === 'true';
  const page = Math.max(1, parseInt(searchParams.get('page') || '1'));
  const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '50')));

  const where: Record<string, unknown> = {};
  if (apiKeyId) where.apiKeyId = apiKeyId;
  if (provider) where.provider = provider;
  if (errorsOnly) where.error = { not: null };

  const [logs, total] = await Promise.all([
    db.llmLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        apiKey: { select: { keyMasked: true, provider: true } },
      },
    }),
    db.llmLog.count({ where }),
  ]);

  return NextResponse.json({
    logs,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
}
