import { NextRequest } from 'next/server';
import { jwtVerify } from 'jose';
import { randomUUID } from 'crypto';

const SESSION_COOKIE = 'bobbetjes_session';

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET || process.env.NEXTAUTH_SECRET;
  if (!secret) return null;
  return new TextEncoder().encode(secret);
};

/** Pure logic: resolve folder from known identity info */
export function resolveUserFolderFromHeaders(
  identity: { email: string | null; sessionId: string | null },
): { folder: string; newSessionId: string | null } {
  if (identity.email) {
    return { folder: identity.email, newSessionId: null };
  }
  if (identity.sessionId) {
    return { folder: `sess_${identity.sessionId}`, newSessionId: null };
  }
  const newId = randomUUID();
  return { folder: `sess_${newId}`, newSessionId: newId };
}

/** Extract identity info from a NextRequest (JWT + cookie) */
export async function extractIdentity(
  request: NextRequest,
): Promise<{ email: string | null; sessionId: string | null }> {
  // Try JWT first
  const authHeader = request.headers.get('Authorization');
  if (authHeader?.startsWith('Bearer ')) {
    const token = authHeader.slice(7);
    const secret = getJwtSecret();
    if (secret) {
      try {
        const { payload } = await jwtVerify(token, secret);
        if (payload.email && typeof payload.email === 'string') {
          return { email: payload.email, sessionId: null };
        }
      } catch {
        // Invalid token — fall through
      }
    }
  }

  // Try session cookie
  const sessionCookie = request.cookies.get(SESSION_COOKIE);
  if (sessionCookie?.value) {
    return { email: null, sessionId: sessionCookie.value };
  }

  return { email: null, sessionId: null };
}

/** Full resolver: extracts identity from request and resolves folder */
export async function resolveUserFolder(
  request: NextRequest,
): Promise<{ folder: string; newSessionId: string | null; authMode: 'logged_in' | 'guest' }> {
  const identity = await extractIdentity(request);
  const resolved = resolveUserFolderFromHeaders(identity);
  return {
    ...resolved,
    authMode: identity.email ? 'logged_in' : 'guest',
  };
}

export { SESSION_COOKIE };
