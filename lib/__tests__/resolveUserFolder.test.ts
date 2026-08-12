import { describe, it, expect } from 'vitest';
import { resolveUserFolderFromHeaders } from '../resolveUserFolder';

describe('resolveUserFolderFromHeaders', () => {
  it('returns email when JWT email is provided', () => {
    const result = resolveUserFolderFromHeaders({ email: 'user@example.com', sessionId: null });
    expect(result).toEqual({ folder: 'user@example.com', newSessionId: null });
  });

  it('returns session folder when sessionId is provided', () => {
    const result = resolveUserFolderFromHeaders({ email: null, sessionId: 'abc-123' });
    expect(result).toEqual({ folder: 'sess_abc-123', newSessionId: null });
  });

  it('generates new session when neither email nor sessionId', () => {
    const result = resolveUserFolderFromHeaders({ email: null, sessionId: null });
    expect(result.folder).toMatch(/^sess_[a-f0-9-]+$/);
    expect(result.newSessionId).toBeTruthy();
  });
});
