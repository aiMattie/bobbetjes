import { describe, it, expect } from 'vitest';
import { getGitHubTokenFromCookie } from '@/lib/github.auth';

describe('getGitHubTokenFromCookie', () => {
  it('rejects a plaintext cookie value', () => {
    // Only the encrypted 'v1.' form is accepted — see lib/github.auth.ts.
    expect(getGitHubTokenFromCookie('abc123')).toBeNull();
  });
  it('returns null for undefined', () => {
    expect(getGitHubTokenFromCookie(undefined)).toBeNull();
  });
  it('returns null for empty string', () => {
    expect(getGitHubTokenFromCookie('')).toBeNull();
  });
});
