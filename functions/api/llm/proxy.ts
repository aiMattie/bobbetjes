// Cloudflare Pages Function — LLM CORS proxy for the static build.
//
// The visitor brings their own API key (stored in the browser); this forwards
// the request to the provider so the browser doesn't hit provider CORS. It
// stores nothing: no database, no logging, no key retention.
//
// This is the second implementation of the proxy — app/api/llm/proxy/route.ts
// serves the server build. The guards below mirror that route on purpose; a
// change to one belongs in the other, or the static deployment silently
// becomes the weaker of the two.
//
// Rate limiting is NOT done here. Pages Functions run in short-lived isolates,
// so an in-memory counter would be trivially bypassed. Configure a Cloudflare
// rate limiting rule on /api/llm/proxy instead — see SECURITY.md.

interface Env {
  /** Comma-separated origins allowed for the local-model provider. Empty = off. */
  ALLOWED_LOCAL_LLM_ORIGINS?: string;
}

const MAX_BODY_BYTES = 512 * 1024;
const MAX_MESSAGES = 100;
const MAX_MESSAGE_CHARS = 100_000;
const MAX_OUTPUT_TOKENS = 8192;
const PROVIDERS = ['claude', 'openai', 'gemini', 'grok', 'ollama'] as const;

/**
 * Rejects cross-site callers. Without this the endpoint is an open relay that
 * any page on the internet can drive.
 */
function sameOrigin(request: Request): boolean {
  const host = request.headers.get('host');
  if (!host) return false;
  const candidate = request.headers.get('origin') ?? request.headers.get('referer');
  if (!candidate) return false;
  try {
    return new URL(candidate).host === host;
  } catch {
    return false;
  }
}

/** Shape check. Anything unexpected is refused rather than passed on. */
function validate(body: unknown): { ok: true; value: ProviderRequest } | { ok: false; error: string } {
  if (typeof body !== 'object' || body === null) return { ok: false, error: 'Ongeldig verzoek' };
  const b = body as Record<string, unknown>;

  if (typeof b.provider !== 'string' || !PROVIDERS.includes(b.provider as never)) {
    return { ok: false, error: 'Onbekende provider' };
  }
  if (typeof b.apiKey !== 'string' || !b.apiKey || b.apiKey.length > 4096) {
    return { ok: false, error: 'apiKey ontbreekt' };
  }
  if (!Array.isArray(b.messages) || b.messages.length === 0 || b.messages.length > MAX_MESSAGES) {
    return { ok: false, error: 'messages ontbreekt of is te lang' };
  }
  for (const m of b.messages) {
    if (
      typeof m !== 'object' || m === null ||
      typeof (m as Record<string, unknown>).role !== 'string' ||
      typeof (m as Record<string, unknown>).content !== 'string' ||
      ((m as Record<string, unknown>).content as string).length > MAX_MESSAGE_CHARS
    ) {
      return { ok: false, error: 'Ongeldig bericht' };
    }
  }
  if (b.systemPrompt !== undefined &&
      (typeof b.systemPrompt !== 'string' || b.systemPrompt.length > MAX_MESSAGE_CHARS)) {
    return { ok: false, error: 'Ongeldige systemPrompt' };
  }
  if (b.model !== undefined && (typeof b.model !== 'string' || b.model.length > 200)) {
    return { ok: false, error: 'Ongeldig model' };
  }
  if (b.temperature !== undefined &&
      (typeof b.temperature !== 'number' || b.temperature < 0 || b.temperature > 2)) {
    return { ok: false, error: 'Ongeldige temperature' };
  }
  if (b.maxTokens !== undefined &&
      (typeof b.maxTokens !== 'number' || b.maxTokens < 1 || b.maxTokens > MAX_OUTPUT_TOKENS)) {
    return { ok: false, error: 'Ongeldige maxTokens' };
  }

  return { ok: true, value: b as unknown as ProviderRequest };
}

/**
 * For the local-model provider the caller supplies a base URL, so the worker
 * would fetch whatever host they name. Only origins the operator listed are
 * accepted, and the list is empty by default.
 */
function localOriginAllowed(baseUrl: string, allowed: string | undefined): boolean {
  const list = (allowed ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  if (list.length === 0) return false;
  let url: URL;
  try {
    url = new URL(baseUrl);
  } catch {
    return false;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return false;
  if (url.username || url.password) return false;
  return list.some((entry) => {
    try {
      return new URL(entry).origin === url.origin;
    } catch {
      return false;
    }
  });
}

interface ProviderRequest {
  provider: 'claude' | 'openai' | 'gemini' | 'grok' | 'ollama';
  apiKey: string; // for ollama this is the base URL
  messages: { role: string; content: string }[];
  systemPrompt?: string;
  model?: string;
  temperature?: number;
  maxTokens?: number;
  webSearch?: boolean;
}

interface ProviderResult {
  content: string;
  tokensInput: number;
  tokensOutput: number;
  model: string;
}

function json(body: unknown, status = 200, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', ...extra },
  });
}

async function callClaude(b: ProviderRequest, webSearch: boolean): Promise<ProviderResult> {
  const model = b.model || 'claude-sonnet-4-20250514';
  const payload: Record<string, unknown> = {
    model,
    max_tokens: b.maxTokens ?? 2048,
    temperature: b.temperature ?? 0.7,
    messages: b.messages.map((m) => ({
      role: m.role === 'assistant' ? 'assistant' : 'user',
      content: m.content,
    })),
  };
  if (b.systemPrompt) payload.system = b.systemPrompt;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'x-api-key': b.apiKey,
    'anthropic-version': '2023-06-01',
  };
  if (webSearch) {
    payload.tools = [{ type: 'web_search_20250305' }];
    headers['anthropic-beta'] = 'web-search-2025-03-05';
  }
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`Claude API fout (${res.status}): ${await res.text()}`);
  const data = (await res.json()) as {
    content: { type: string; text?: string }[];
    usage?: { input_tokens: number; output_tokens: number };
    model?: string;
  };
  const text = data.content.filter((c) => c.type === 'text' && c.text).map((c) => c.text).join('');
  return {
    content: text || '(geen tekst in antwoord)',
    tokensInput: data.usage?.input_tokens ?? 0,
    tokensOutput: data.usage?.output_tokens ?? 0,
    model: data.model ?? model,
  };
}

async function callOpenAICompatible(b: ProviderRequest, url: string, fallbackModel: string): Promise<ProviderResult> {
  const model = b.model || fallbackModel;
  const messages: { role: string; content: string }[] = [];
  if (b.systemPrompt) messages.push({ role: 'system', content: b.systemPrompt });
  messages.push(...b.messages);
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${b.apiKey}` },
    body: JSON.stringify({ model, messages, temperature: b.temperature ?? 0.7, max_tokens: b.maxTokens ?? 2048 }),
  });
  if (!res.ok) throw new Error(`API fout (${res.status}): ${await res.text()}`);
  const data = (await res.json()) as {
    choices: { message: { content: string } }[];
    usage?: { prompt_tokens: number; completion_tokens: number };
    model?: string;
  };
  return {
    content: data.choices[0]?.message?.content ?? '',
    tokensInput: data.usage?.prompt_tokens ?? 0,
    tokensOutput: data.usage?.completion_tokens ?? 0,
    model: data.model ?? model,
  };
}

async function callGemini(b: ProviderRequest): Promise<ProviderResult> {
  const model = b.model || 'gemini-2.0-flash';
  const payload: Record<string, unknown> = {
    contents: b.messages.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    })),
    generationConfig: { temperature: b.temperature ?? 0.7, maxOutputTokens: b.maxTokens ?? 2048 },
  };
  if (b.systemPrompt) payload.systemInstruction = { parts: [{ text: b.systemPrompt }] };
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${b.apiKey}`,
    { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) },
  );
  if (!res.ok) throw new Error(`Gemini API fout (${res.status}): ${await res.text()}`);
  const data = (await res.json()) as {
    candidates: { content: { parts: { text: string }[] } }[];
    usageMetadata?: { promptTokenCount: number; candidatesTokenCount: number };
  };
  return {
    content: data.candidates[0]?.content?.parts?.map((p) => p.text).join('') ?? '',
    tokensInput: data.usageMetadata?.promptTokenCount ?? 0,
    tokensOutput: data.usageMetadata?.candidatesTokenCount ?? 0,
    model,
  };
}

async function callOllama(b: ProviderRequest): Promise<ProviderResult> {
  const model = b.model || 'llama3';
  const baseUrl = b.apiKey.replace(/\/+$/, '');
  const messages: { role: string; content: string }[] = [];
  if (b.systemPrompt) messages.push({ role: 'system', content: b.systemPrompt });
  messages.push(...b.messages);
  const res = await fetch(`${baseUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, messages, stream: false, options: { temperature: b.temperature ?? 0.7, num_predict: b.maxTokens ?? 2048 } }),
  });
  if (!res.ok) throw new Error(`Ollama fout (${res.status}): ${await res.text()}`);
  const data = (await res.json()) as { message: { content: string }; prompt_eval_count?: number; eval_count?: number };
  return {
    content: data.message?.content ?? '',
    tokensInput: data.prompt_eval_count ?? 0,
    tokensOutput: data.eval_count ?? 0,
    model,
  };
}

async function callProvider(b: ProviderRequest): Promise<ProviderResult> {
  switch (b.provider) {
    case 'claude':
      if (b.webSearch) {
        try { return await callClaude(b, true); } catch { return await callClaude(b, false); }
      }
      return callClaude(b, false);
    case 'openai':
      return callOpenAICompatible(b, 'https://api.openai.com/v1/chat/completions', 'gpt-4o-mini');
    case 'grok':
      return callOpenAICompatible(b, 'https://api.x.ai/v1/chat/completions', 'grok-3-mini');
    case 'gemini':
      return callGemini(b);
    case 'ollama':
      return callOllama(b);
    default:
      throw new Error(`Onbekende provider: ${b.provider}`);
  }
}

export const onRequestPost: PagesFunction<Env> = async (ctx) => {
  if (!sameOrigin(ctx.request)) {
    return json({ error: 'Forbidden' }, 403);
  }

  const raw = await ctx.request.text();
  if (raw.length > MAX_BODY_BYTES) {
    return json({ error: 'Verzoek te groot' }, 413);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return json({ error: 'Ongeldige JSON' }, 400);
  }

  const checked = validate(parsed);
  if (!checked.ok) {
    return json({ error: checked.error }, 400);
  }
  const body = checked.value;

  if (body.provider === 'ollama' &&
      !localOriginAllowed(body.apiKey, ctx.env.ALLOWED_LOCAL_LLM_ORIGINS)) {
    return json({ error: 'Local LLM origin not allow-listed' }, 403);
  }

  const startTime = Date.now();
  try {
    const result = await callProvider(body);
    return json({
      content: result.content,
      tokensInput: result.tokensInput,
      tokensOutput: result.tokensOutput,
      model: result.model,
      provider: body.provider,
      durationMs: Date.now() - startTime,
    });
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : 'Onbekende fout' }, 502);
  }
};
