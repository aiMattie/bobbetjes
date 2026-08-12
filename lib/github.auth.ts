import { NextRequest, NextResponse } from 'next/server';
import { getUserFromToken } from '@/lib/auth';
import {
  assertClonePathAllowed,
  getClientIp,
  rateLimit,
  verifySameOrigin,
} from '@/lib/security';
import { decryptLegacyFields, decryptString } from '@/lib/crypto';

async function decryptTokenFromDb(userId: string): Promise<string | null> {
  const { default: db } = await import('@/lib/db');
  const oauthToken = await db.userOAuthToken.findUnique({
    where: { userId_provider: { userId, provider: 'github' } },
  });
  if (!oauthToken) return null;
  try {
    if (oauthToken.accessTokenEnc.startsWith('v1.')) {
      return decryptString(oauthToken.accessTokenEnc);
    }
    return decryptLegacyFields(oauthToken.accessTokenEnc, oauthToken.iv);
  } catch (err) {
    console.error('[github.auth] decrypt failed:', err instanceof Error ? err.message : 'unknown');
    return null;
  }
}

/**
 * Guest-mode GitHub token. Only the encrypted ('v1.') form is accepted — a
 * plaintext token in a cookie would be readable from any backup, log or proxy
 * that happens to capture the request.
 */
export function getGitHubTokenFromCookie(value: string | undefined): string | null {
  if (!value || !value.startsWith('v1.')) return null;
  try {
    return decryptString(value);
  } catch {
    return null;
  }
}

export async function getGitHubToken(request: NextRequest): Promise<string | null> {
  const user = await getUserFromToken(request);
  if (user) {
    return decryptTokenFromDb(user.id);
  }
  return getGitHubTokenFromCookie(request.cookies.get('github_token')?.value);
}

/**
 * Standard guard for every route that touches a repository: same-origin,
 * authenticated, rate limited, and holding a GitHub token of its own.
 *
 * These endpoints clone, write, commit and push. Without this they would let
 * any anonymous caller drive git operations using whatever credentials the
 * server happens to have.
 */
export async function requireGitHubAccess(
  request: NextRequest,
  bucket: string,
  limit = 30,
): Promise<{ error: NextResponse } | { token: string; userId: string | null }> {
  if (!verifySameOrigin(request)) {
    return { error: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) };
  }

  const user = await getUserFromToken(request);
  const token = await getGitHubToken(request);
  if (!token) {
    return {
      error: NextResponse.json(
        { error: 'Koppel eerst je GitHub account' },
        { status: 401 },
      ),
    };
  }

  const rl = rateLimit(`${bucket}:${user?.id ?? getClientIp(request)}`, {
    limit,
    windowMs: 60_000,
  });
  if (!rl.ok) {
    return {
      error: NextResponse.json({ error: 'Te veel verzoeken' }, { status: 429 }),
    };
  }

  return { token, userId: user?.id ?? null };
}

/**
 * Validates a caller-supplied clone path. Resolves it and confirms it sits
 * inside CLONE_DIR, so a crafted path cannot reach the rest of the filesystem.
 */
export function resolveClonePath(clonePath: unknown): string | null {
  if (typeof clonePath !== 'string' || !clonePath) return null;
  try {
    return assertClonePathAllowed(clonePath);
  } catch {
    return null;
  }
}
