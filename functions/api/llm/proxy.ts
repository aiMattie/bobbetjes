// Cloudflare Pages Function — slim LLM CORS proxy for the public (static)
// bobbetjes.nl build. The visitor brings their own API key (stored in the
// browser); this only forwards the request to the provider so the browser
// doesn't hit provider CORS. Unlike app/api/llm/proxy/route.ts it has NO database
// logging, NO auth, and NO CLI/OAuth profile fallback — those belong to the
// private host version. Pure fetch → runs on the edge.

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

export const onRequestPost: PagesFunction = async (ctx) => {
  let body: ProviderRequest;
  try {
    body = (await ctx.request.json()) as ProviderRequest;
  } catch {
    return json({ error: 'Ongeldige JSON' }, 400);
  }
  if (!body.provider || !body.apiKey || body.apiKey === 'oauth' || !body.messages) {
    // The public build has no CLI/OAuth fallback — a real key is required.
    return json({ error: 'Verplichte velden: provider, apiKey, messages' }, 400);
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
