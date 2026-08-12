import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock fetch globally
const mockFetch = vi.fn();
vi.stubGlobal('fetch', mockFetch);

// Must import AFTER mocking
import { ConversationLogger } from '@/lib/conversationLogger';

describe('ConversationLogger', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Reset singleton
    (ConversationLogger as unknown as { instance: undefined }).instance = undefined;
  });

  describe('startThread', () => {
    it('creates a thread via API and returns thread ID', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ id: 'thread-123' }),
      });

      const logger = ConversationLogger.getInstance();
      const id = await logger.startThread('intake', 'Klant Intake');

      expect(mockFetch).toHaveBeenCalledWith('/api/conversation-log', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'createThread',
          channel: 'intake',
          title: 'Klant Intake',
        }),
      });
      expect(id).toBe('thread-123');
    });

    it('returns empty string on API failure', async () => {
      mockFetch.mockResolvedValueOnce({ ok: false });

      const logger = ConversationLogger.getInstance();
      const id = await logger.startThread('intake', 'Test');
      expect(id).toBe('');
    });
  });

  describe('logMessage', () => {
    it('posts message to API and returns message ID', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ id: 'msg-456', sequence: 1 }),
      });

      const logger = ConversationLogger.getInstance();
      const id = await logger.logMessage('thread-123', {
        role: 'klant',
        type: 'chat',
        sender: 'Klant',
        content: 'Hallo!',
      });

      expect(id).toBe('msg-456');
      const body = JSON.parse(mockFetch.mock.calls[0][1].body);
      expect(body.action).toBe('logMessage');
      expect(body.threadId).toBe('thread-123');
      expect(body.content).toBe('Hallo!');
    });

    it('skips logging if threadId is empty', async () => {
      const logger = ConversationLogger.getInstance();
      const id = await logger.logMessage('', {
        role: 'klant',
        type: 'chat',
        sender: 'Klant',
        content: 'Hallo!',
      });

      expect(id).toBe('');
      expect(mockFetch).not.toHaveBeenCalled();
    });
  });

  describe('startProject', () => {
    it('creates master thread and department sub-threads', async () => {
      let callCount = 0;
      mockFetch.mockImplementation(async () => {
        callCount++;
        return {
          ok: true,
          json: async () => ({ id: `thread-${callCount}` }),
        };
      });

      const logger = ConversationLogger.getInstance();
      const threads = await logger.startProject(null, 'Test Project');

      // Master thread + 8 department threads = 9 calls
      expect(mockFetch).toHaveBeenCalledTimes(9);
      expect(threads.intake).toBeTruthy();
      expect(threads.orchestrator).toBeTruthy();
      expect(threads.development).toBeTruthy();
    });
  });

  describe('closeThread', () => {
    it('closes a thread via API', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ ok: true }),
      });

      const logger = ConversationLogger.getInstance();
      await logger.closeThread('thread-123', 'completed');

      const body = JSON.parse(mockFetch.mock.calls[0][1].body);
      expect(body.action).toBe('closeThread');
      expect(body.threadId).toBe('thread-123');
      expect(body.status).toBe('completed');
    });

    it('skips if threadId is empty', async () => {
      const logger = ConversationLogger.getInstance();
      await logger.closeThread('');
      expect(mockFetch).not.toHaveBeenCalled();
    });
  });
});
