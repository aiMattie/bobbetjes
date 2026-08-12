import path from 'path';
import { NextRequest } from 'next/server';
import { timingSafeEqual } from 'crypto';
import { cloneRoot } from '@/lib/env';

export function safeJoin(baseDir: string, userPath: string): string {
  if (typeof userPath !== 'string' || !userPath.length) {
    throw new Error('Invalid path');
  }
  if (path.isAbsolute(userPath) || userPath.includes('\0')) {
    throw new Error('Invalid path');
  }
  const base = path.resolve(baseDir);
  const resolved = path.resolve(base, userPath);
  if (resolved !== base && !resolved.startsWith(base + path.sep)) {
    throw new Error('Path traversal detected');
  }
  return resolved;
}

export function getCloneDir(): string {
  return path.resolve(cloneRoot());
}

export function assertClonePathAllowed(clonePath: string): string {
  const base = getCloneDir();
  const resolved = path.resolve(clonePath);
  if (resolved !== base && !resolved.startsWith(base + path.sep)) {
    throw new Error('Clone path outside allowed directory');
  }
  return resolved;
}

type Bucket = { count: number; reset: number };
const buckets = new Map<string, Bucket>();

export function rateLimit(
  key: string,
  opts: { limit: number; windowMs: number },
): { ok: boolean; remaining: number; retryAfterMs: number } {
  const now = Date.now();
  const existing = buckets.get(key);
  if (!existing || existing.reset <= now) {
    buckets.set(key, { count: 1, reset: now + opts.windowMs });
    return { ok: true, remaining: opts.limit - 1, retryAfterMs: 0 };
  }
  if (existing.count >= opts.limit) {
    return { ok: false, remaining: 0, retryAfterMs: existing.reset - now };
  }
  existing.count += 1;
  return { ok: true, remaining: opts.limit - existing.count, retryAfterMs: 0 };
}

setInterval(() => {
  const now = Date.now();
  for (const [k, v] of buckets) if (v.reset <= now) buckets.delete(k);
}, 60_000).unref?.();

export function getClientIp(request: NextRequest): string {
  return (
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    'unknown'
  );
}

export function verifySameOrigin(request: NextRequest): boolean {
  const method = request.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return true;
  const origin = request.headers.get('origin');
  const referer = request.headers.get('referer');
  const host = request.headers.get('host');
  if (!host) return false;
  const allowedHosts = new Set<string>([host]);
  const envUrl = process.env.NEXTAUTH_URL || process.env.NEXT_PUBLIC_BASE_URL;
  if (envUrl) {
    try {
      allowedHosts.add(new URL(envUrl).host);
    } catch {
      /* ignore */
    }
  }
  const candidate = origin || referer;
  if (!candidate) return false;
  try {
    const candidateHost = new URL(candidate).host;
    return allowedHosts.has(candidateHost);
  } catch {
    return false;
  }
}

export function constantTimeEqual(a: string | undefined | null, b: string | undefined | null): boolean {
  if (!a || !b) return false;
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}
