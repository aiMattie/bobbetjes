import { timingSafeEqual } from 'crypto';

export const OAUTH_STATE_COOKIE = 'github_oauth_state';
export const OAUTH_STATE_MAX_AGE_S = 10 * 60;

/**
 * Compares the state returned by the provider against the one we issued.
 * Constant-time, and false for anything malformed or missing.
 */
export function stateMatches(
  fromProvider: string | null | undefined,
  fromCookie: string | undefined,
): boolean {
  if (!fromProvider || !fromCookie) return false;
  if (fromProvider.length !== fromCookie.length) return false;
  return timingSafeEqual(Buffer.from(fromProvider), Buffer.from(fromCookie));
}
