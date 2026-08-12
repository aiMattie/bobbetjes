'use client';

import { resolveForRole, type LLMProvider } from '@/lib/llmKeys';
import type { ModelRole } from '@/lib/types';

export interface LLMMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface ChatWithLLMOptions {
  messages: LLMMessage[];
  systemPrompt?: string;
  /** Override provider (bypasses role resolution) */
  provider?: LLMProvider;
  /** Role-based model selection — ignored if provider is set */
  role?: ModelRole;
  /** Override model (used with provider override for cheap model selection) */
  model?: string;
  temperature?: number;
  maxTokens?: number;
  webSearch?: boolean;
  /** CLI session UUID for conversation resume */
  sessionId?: string;
  /** Working directory for CLI sessions (e.g. cloned repo path) */
  cwd?: string;
}

export interface LLMResponse {
  content: string;
  tokensInput: number;
  tokensOutput: number;
  model: string;
  provider: string;
  durationMs: number;
  /** CLI session UUID — store this for conversation resume */
  sessionId?: string;
}

export async function chatWithLLM(options: ChatWithLLMOptions): Promise<LLMResponse> {
  let provider: LLMProvider;
  let apiKey: string;
  let model: string | undefined;

  try {
    const resolved = resolveForRole(options.role);
    provider = options.provider || resolved.provider;
    apiKey = resolved.apiKey;
    model = options.model || (options.provider ? undefined : resolved.model);
  } catch {
    // No API key configured — try OAuth mode
    provider = options.provider || 'claude';
    apiKey = 'oauth';
    model = undefined;
  }

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };

  const token = typeof window !== 'undefined'
    ? localStorage.getItem('bobbetjes_token')
    : null;
  if (token && apiKey === 'oauth') {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch('/api/llm/proxy', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      provider,
      apiKey,
      model,
      messages: options.messages,
      systemPrompt: options.systemPrompt,
      temperature: options.temperature ?? 0.7,
      maxTokens: options.maxTokens ?? 2048,
      webSearch: options.webSearch ?? false,
      sessionId: options.sessionId,
      cwd: options.cwd,
    }),
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(
      (errorData as { error?: string }).error ?? `LLM verzoek mislukt (${res.status})`,
    );
  }

  const data = (await res.json()) as {
    content: string;
    tokensInput?: number;
    tokensOutput?: number;
    model?: string;
    provider?: string;
    durationMs?: number;
    sessionId?: string;
  };
  return {
    content: data.content,
    tokensInput: data.tokensInput ?? 0,
    tokensOutput: data.tokensOutput ?? 0,
    model: data.model ?? '',
    provider: data.provider ?? provider,
    durationMs: data.durationMs ?? 0,
    sessionId: data.sessionId,
  };
}
