// ─── Shared LLM Provider Callers ────────────────────────────────────────────
// Extracted from app/api/llm/proxy/route.ts so both the proxy route
// and server-side callers (Slack bot, etc.) can reuse them.

export interface LLMProviderRequest {
  provider: 'claude' | 'openai' | 'gemini' | 'grok' | 'ollama';
  apiKey: string; // For ollama this is the base URL
  messages: { role: string; content: string }[];
  systemPrompt?: string;
  model?: string;
  temperature?: number;
  maxTokens?: number;
  webSearch?: boolean;
}

export interface LLMProviderResult {
  content: string;
  tokensInput: number;
  tokensOutput: number;
  model: string;
}

export function getDefaultModel(provider: string): string {
  switch (provider) {
    case 'claude': return 'claude-sonnet-4-20250514';
    case 'openai': return 'gpt-4o-mini';
    case 'gemini': return 'gemini-2.0-flash';
    case 'grok': return 'grok-3-mini';
    case 'ollama': return 'llama3';
    default: return 'unknown';
  }
}

// ─── Claude (Anthropic) ──────────────────────────────────────────────────────

export async function callClaude(body: LLMProviderRequest, enableWebSearch: boolean): Promise<LLMProviderResult> {
  const model = body.model || 'claude-sonnet-4-20250514';

  const messages = body.messages.map((m) => ({
    role: m.role === 'assistant' ? 'assistant' as const : 'user' as const,
    content: m.content,
  }));

  const payload: Record<string, unknown> = {
    model,
    max_tokens: body.maxTokens ?? 2048,
    temperature: body.temperature ?? 0.7,
    messages,
  };

  if (body.systemPrompt) {
    payload.system = body.systemPrompt;
  }

  if (enableWebSearch) {
    payload.tools = [{ type: 'web_search_20250305' }];
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'x-api-key': body.apiKey,
    'anthropic-version': '2023-06-01',
  };

  if (enableWebSearch) {
    headers['anthropic-beta'] = 'web-search-2025-03-05';
  }

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Claude API fout (${res.status}): ${err}`);
  }

  const data = (await res.json()) as {
    content: { type: string; text?: string }[];
    usage?: { input_tokens: number; output_tokens: number };
    model?: string;
  };

  const textParts = data.content
    .filter((c) => c.type === 'text' && c.text)
    .map((c) => c.text!)
    .join('');

  return {
    content: textParts || '(geen tekst in antwoord)',
    tokensInput: data.usage?.input_tokens ?? 0,
    tokensOutput: data.usage?.output_tokens ?? 0,
    model: data.model ?? body.model ?? 'claude-sonnet-4-20250514',
  };
}

// ─── OpenAI ──────────────────────────────────────────────────────────────────

export async function callOpenAI(body: LLMProviderRequest): Promise<LLMProviderResult> {
  const model = body.model || 'gpt-4o-mini';

  const messages: { role: string; content: string }[] = [];
  if (body.systemPrompt) {
    messages.push({ role: 'system', content: body.systemPrompt });
  }
  messages.push(...body.messages);

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${body.apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: body.temperature ?? 0.7,
      max_tokens: body.maxTokens ?? 2048,
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`OpenAI API fout (${res.status}): ${err}`);
  }

  const data = (await res.json()) as {
    choices: { message: { content: string } }[];
    usage?: { prompt_tokens: number; completion_tokens: number };
    model?: string;
  };
  return {
    content: data.choices[0]?.message?.content ?? '',
    tokensInput: data.usage?.prompt_tokens ?? 0,
    tokensOutput: data.usage?.completion_tokens ?? 0,
    model: data.model ?? body.model ?? 'gpt-4o-mini',
  };
}

// ─── Gemini ──────────────────────────────────────────────────────────────────

export async function callGemini(body: LLMProviderRequest): Promise<LLMProviderResult> {
  const model = body.model || 'gemini-2.0-flash';

  const contents = body.messages.map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }));

  const payload: Record<string, unknown> = {
    contents,
    generationConfig: {
      temperature: body.temperature ?? 0.7,
      maxOutputTokens: body.maxTokens ?? 2048,
    },
  };

  if (body.systemPrompt) {
    payload.systemInstruction = { parts: [{ text: body.systemPrompt }] };
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${body.apiKey}`;

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Gemini API fout (${res.status}): ${err}`);
  }

  const data = (await res.json()) as {
    candidates: { content: { parts: { text: string }[] } }[];
    usageMetadata?: { promptTokenCount: number; candidatesTokenCount: number };
  };
  return {
    content: data.candidates[0]?.content?.parts?.map((p) => p.text).join('') ?? '',
    tokensInput: data.usageMetadata?.promptTokenCount ?? 0,
    tokensOutput: data.usageMetadata?.candidatesTokenCount ?? 0,
    model: body.model ?? 'gemini-2.0-flash',
  };
}

// ─── Grok (xAI) ─────────────────────────────────────────────────────────────

export async function callGrok(body: LLMProviderRequest): Promise<LLMProviderResult> {
  const model = body.model || 'grok-3-mini';

  const messages: { role: string; content: string }[] = [];
  if (body.systemPrompt) {
    messages.push({ role: 'system', content: body.systemPrompt });
  }
  messages.push(...body.messages);

  const res = await fetch('https://api.x.ai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${body.apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: body.temperature ?? 0.7,
      max_tokens: body.maxTokens ?? 2048,
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Grok API fout (${res.status}): ${err}`);
  }

  const data = (await res.json()) as {
    choices: { message: { content: string } }[];
    usage?: { prompt_tokens: number; completion_tokens: number };
    model?: string;
  };
  return {
    content: data.choices[0]?.message?.content ?? '',
    tokensInput: data.usage?.prompt_tokens ?? 0,
    tokensOutput: data.usage?.completion_tokens ?? 0,
    model: data.model ?? body.model ?? 'grok-3-mini',
  };
}

// ─── Ollama (Local) ─────────────────────────────────────────────────────────

export async function callOllama(body: LLMProviderRequest): Promise<LLMProviderResult> {
  const model = body.model || 'llama3';
  // For Ollama, apiKey field stores the base URL
  const baseUrl = body.apiKey.replace(/\/+$/, '');

  const messages: { role: string; content: string }[] = [];
  if (body.systemPrompt) {
    messages.push({ role: 'system', content: body.systemPrompt });
  }
  messages.push(...body.messages);

  const res = await fetch(`${baseUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      messages,
      stream: false,
      options: {
        temperature: body.temperature ?? 0.7,
        num_predict: body.maxTokens ?? 2048,
      },
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Ollama fout (${res.status}): ${err}`);
  }

  const data = (await res.json()) as {
    message: { content: string };
    prompt_eval_count?: number;
    eval_count?: number;
  };
  return {
    content: data.message?.content ?? '',
    tokensInput: data.prompt_eval_count ?? 0,
    tokensOutput: data.eval_count ?? 0,
    model: body.model ?? 'llama3',
  };
}

// ─── Dispatch ───────────────────────────────────────────────────────────────

export async function callProvider(body: LLMProviderRequest): Promise<LLMProviderResult> {
  switch (body.provider) {
    case 'claude': {
      if (body.webSearch) {
        try {
          return await callClaude(body, true);
        } catch {
          return await callClaude(body, false);
        }
      }
      return await callClaude(body, false);
    }
    case 'openai':
      return await callOpenAI(body);
    case 'gemini':
      return await callGemini(body);
    case 'grok':
      return await callGrok(body);
    case 'ollama':
      return await callOllama(body);
    default:
      throw new Error(`Onbekende provider: ${body.provider}`);
  }
}
