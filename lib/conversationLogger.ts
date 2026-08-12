'use client';

import { chatWithLLM, type LLMResponse, type LLMMessage, type ChatWithLLMOptions } from '@/lib/llmClient';

type Channel = 'intake' | 'orchestrator' | 'pm' | 'design' | 'marketing' | 'development' | 'qa' | 'feedback';
type MessageRole = 'system' | 'user' | 'assistant' | 'bobbetje' | 'orchestrator' | 'klant';
type MessageType = 'chat' | 'llm_call' | 'decision' | 'clarification' | 'handoff' | 'task_start' | 'task_complete' | 'error' | 'announcement';

export type ThreadMap = Partial<Record<Channel, string>>;

interface LogMessageParams {
  role: MessageRole;
  type: MessageType;
  sender: string;
  content: string;
  parentMessageId?: string;
  metadata?: Record<string, unknown>;
}

interface LLMCallParams {
  sender: string;
  messages: LLMMessage[];
  systemPrompt?: string;
  provider?: ChatWithLLMOptions['provider'];
  model?: string;
  temperature?: number;
  maxTokens?: number;
  role?: ChatWithLLMOptions['role'];
  webSearch?: boolean;
  metadata?: Record<string, unknown>;
}

async function postLog(body: Record<string, unknown>): Promise<Record<string, unknown>> {
  try {
    const res = await fetch('/api/conversation-log', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) return {};
    return (await res.json()) as Record<string, unknown>;
  } catch {
    return {};
  }
}

export class ConversationLogger {
  private static instance: ConversationLogger;

  static getInstance(): ConversationLogger {
    if (!ConversationLogger.instance) {
      ConversationLogger.instance = new ConversationLogger();
    }
    return ConversationLogger.instance;
  }

  /** Create master thread + department sub-threads for a project */
  async startProject(
    projectId: string | null,
    projectName: string,
    sessionId?: string,
  ): Promise<ThreadMap> {
    const metadata = sessionId ? { sessionId } : undefined;

    // Create master thread
    const masterRes = await postLog({
      action: 'createThread',
      channel: 'orchestrator',
      title: projectName,
      projectId: projectId ?? undefined,
      metadata,
    });
    const masterId = (masterRes.id as string) || '';

    // Create department sub-threads in parallel
    const channels: Channel[] = ['intake', 'orchestrator', 'pm', 'design', 'marketing', 'development', 'qa', 'feedback'];
    const threadEntries = await Promise.all(
      channels.map(async (channel) => {
        const res = await postLog({
          action: 'createThread',
          channel,
          title: `${projectName} — ${channel}`,
          projectId: projectId ?? undefined,
          parentThreadId: masterId || undefined,
          metadata,
        });
        return [channel, (res.id as string) || ''] as const;
      }),
    );

    const threads: ThreadMap = {};
    for (const [channel, id] of threadEntries) {
      threads[channel] = id;
    }
    return threads;
  }

  /** Create a standalone thread */
  async startThread(
    channel: Channel,
    title: string,
    opts?: { projectId?: string; parentThreadId?: string; metadata?: Record<string, unknown> },
  ): Promise<string> {
    const res = await postLog({
      action: 'createThread',
      channel,
      title,
      ...opts,
    });
    return (res.id as string) || '';
  }

  /** Link orphan threads to a project */
  async linkToProject(threadIds: string[], projectId: string): Promise<void> {
    await postLog({
      action: 'linkThreads',
      threadIds,
      projectId,
    });
  }

  /** Log any message to a thread */
  async logMessage(threadId: string, msg: LogMessageParams): Promise<string> {
    if (!threadId) return '';
    const res = await postLog({
      action: 'logMessage',
      threadId,
      ...msg,
    });
    return (res.id as string) || '';
  }

  /** Log an LLM call — calls chatWithLLM and logs both request and response */
  async llmCall(threadId: string, opts: LLMCallParams): Promise<LLMResponse> {
    const llmOptions: ChatWithLLMOptions = {
      messages: opts.messages,
      systemPrompt: opts.systemPrompt,
      provider: opts.provider,
      model: opts.model,
      temperature: opts.temperature,
      maxTokens: opts.maxTokens,
      role: opts.role,
      webSearch: opts.webSearch,
    };

    const response = await chatWithLLM(llmOptions);

    // Log the call (fire-and-forget)
    if (threadId) {
      postLog({
        action: 'logMessage',
        threadId,
        role: 'assistant',
        type: 'llm_call',
        sender: opts.sender,
        content: response.content,
        llmRequest: {
          messages: opts.messages,
          systemPrompt: opts.systemPrompt,
          temperature: opts.temperature,
          maxTokens: opts.maxTokens,
        },
        llmResponse: response.content,
        llmProvider: response.provider,
        llmModel: response.model,
        tokensInput: response.tokensInput,
        tokensOutput: response.tokensOutput,
        durationMs: response.durationMs,
        metadata: opts.metadata,
      }).catch(() => {});
    }

    return response;
  }

  /** Close a thread */
  async closeThread(threadId: string, status: 'completed' | 'error' = 'completed'): Promise<void> {
    if (!threadId) return;
    await postLog({ action: 'closeThread', threadId, status });
  }

  /** Close all threads for a project */
  async closeProject(threads: ThreadMap): Promise<void> {
    await Promise.all(
      Object.values(threads)
        .filter(Boolean)
        .map((id) => this.closeThread(id!, 'completed')),
    );
  }
}

/** Convenience singleton */
export const conversationLogger = ConversationLogger.getInstance();
