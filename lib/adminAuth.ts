import { NextRequest, NextResponse } from 'next/server';
import { getUserFromToken } from '@/lib/auth';
import { constantTimeEqual, rateLimit, getClientIp } from '@/lib/security';

/**
 * Header-secret guard for operational endpoints (`x-admin-secret`).
 *
 * Unset ADMIN_SECRET means the endpoint is closed, not open — an unconfigured
 * instance must never expose these. Comparison is constant-time and rate
 * limited per IP so the header cannot be brute-forced.
 */
export function requireAdminSecret(request: NextRequest): NextResponse | null {
  const ip = getClientIp(request);
  const rl = rateLimit(`admin-secret:${ip}`, { limit: 10, windowMs: 60_000 });
  if (!rl.ok) {
    return NextResponse.json({ error: 'Te veel verzoeken' }, { status: 429 });
  }

  const expected = process.env.ADMIN_SECRET;
  if (!expected || expected.length < 32) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  if (!constantTimeEqual(request.headers.get('x-admin-secret'), expected)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  return null;
}

export async function requireSuperAdmin(request: NextRequest) {
  const user = await getUserFromToken(request);
  if (!user) {
    return { error: NextResponse.json({ error: 'Niet ingelogd' }, { status: 401 }) };
  }
  if (user.role !== 'super_admin') {
    return { error: NextResponse.json({ error: 'Geen toegang' }, { status: 403 }) };
  }
  return { user };
}
