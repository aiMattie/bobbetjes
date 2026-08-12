import { jwtVerify, SignJWT } from 'jose';
import { NextRequest } from 'next/server';
import db from '@/lib/db';

const WEAK_SECRETS = new Set([
  'dev-secret-bobbetjes-2026-change-in-production',
  'change-me',
  'secret',
]);

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET || process.env.NEXTAUTH_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET or NEXTAUTH_SECRET must be set');
  }
  if (process.env.NODE_ENV === 'production') {
    if (secret.length < 32 || WEAK_SECRETS.has(secret)) {
      throw new Error('JWT secret is too weak for production (need ≥32 chars, not a default)');
    }
  }
  return new TextEncoder().encode(secret);
};

export async function createToken(userId: string, email: string): Promise<string> {
  return new SignJWT({ sub: userId, email })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(getJwtSecret());
}

export async function getUserFromToken(request: NextRequest) {
  const authHeader = request.headers.get('Authorization');
  let token: string | null = null;
  if (authHeader?.startsWith('Bearer ')) {
    token = authHeader.slice(7);
  } else {
    token = request.cookies.get('bobbetjes_token')?.value ?? null;
  }
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (!payload.sub) return null;

    const user = await db.user.findUnique({
      where: { id: payload.sub },
    });

    return user;
  } catch {
    return null;
  }
}
