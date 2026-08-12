import { NextRequest, NextResponse } from 'next/server';
import { createHash } from 'crypto';
import { z } from 'zod';
import db from '@/lib/db';
import { getUserFromToken } from '@/lib/auth';
import {
  callProvider,
  getDefaultModel,
  type LLMProviderRequest,
  type LLMProviderResult,
} from '@/lib/llmProviders';
import { rateLimit, getClientIp, verifySameOrigin } from '@/lib/security';
import { assertLocalLlmOriginAllowed } from '@/lib/llmOrigins';
import { llmLogging } from '@/lib/env';

// The proxy exists only because browsers cannot call LLM providers directly
// (CORS). It forwards the caller's own key and never persists it in plaintext.

const MAX_BODY_BYTES = 512 * 1024;
const MAX_MESSAGES = 100;
const MAX_MESSAGE_CHARS = 100_000;
const MAX_OUTPUT_TOKENS = 8192;

const bodySchema = z.object({
  provider: z.enum(['claude', 'openai', 'gemini', 'grok', 'ollama']),
  apiKey: z.string().min(1).max(4096),
  messages: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant', 'system']),
        content: z.string().max(MAX_MESSAGE_CHARS),
      }),
    )
    .min(1)
    .max(MAX_MESSAGES),
  systemPrompt: z.string().max(MAX_MESSAGE_CHARS).optional(),
  model: z.string().max(200).optional(),
  temperature: z.number().min(0).max(2).optional(),
  maxTokens: z.number().int().min(1).max(MAX_OUTPUT_TOKENS).optional(),
  webSearch: z.boolean().optional(),
});

function hashKey(key: string): string {
  return createHash('sha256').update(key).digest('hex');
}

function maskKey(key: string): string {
  if (key.length <= 8) return '****';
  return key.slice(0, 4) + '...' + key.slice(-4);
}

/**
 * Usage bookkeeping. Off by default: a self-hosted instance should not retain
 * other people's prompts. Enable with LLM_LOGGING=usage (counters only) or
 * LLM_LOGGING=content (also stores prompt/response bodies). The plaintext key
 * is never written under any setting — only a SHA-256 hash and a mask.
 */
async function logUsage(
  body: LLMProviderRequest,
  output: string,
  error: string | null,
  durationMs: number,
  ip: string | null,
) {
  const mode = llmLogging();
  if (mode === 'off') return;

  try {
    const keyHash = hashKey(body.apiKey);
    const model = body.model || getDefaultModel(body.provider);

    const apiKey = await db.llmApiKey.upsert({
      where: { keyHash },
      update: { lastUsedAt: new Date(), useCount: { increment: 1 } },
      create: {
        provider: body.provider,
        keyHash,
        keyMasked: maskKey(body.apiKey),
        firstSeenIp: mode === 'content' ? ip : null,
      },
    });

    await db.llmLog.create({
      data: {
        apiKeyId: apiKey.id,
        provider: body.provider,
        model,
        input:
          mode === 'content'
            ? {
                messages: body.messages,
                systemPrompt: body.systemPrompt ?? null,
                temperature: body.temperature,
                maxTokens: body.maxTokens,
                webSearch: body.webSearch,
              }
            : { redacted: true, messageCount: body.messages.length },
        output: mode === 'content' && !error ? output : '',
        error,
        durationMs,
        ip: mode === 'content' ? ip : null,
      },
    });
  } catch (e) {
    // Never let bookkeeping break the proxy, and never echo the payload.
    console.error('LLM usage logging failed:', e instanceof Error ? e.message : 'unknown');
  }
}

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const ip = getClientIp(request);
  const user = await getUserFromToken(request);

  // Rate limit: logged-in users get a higher budget than anonymous IPs.
  const limiterKey = user ? `llm:user:${user.id}` : `llm:ip:${ip}`;
  const perMinute = user ? 60 : 20;
  const perHour = user ? 600 : 100;
  const rlMin = rateLimit(`${limiterKey}:m`, { limit: perMinute, windowMs: 60_000 });
  const rlHr = rateLimit(`${limiterKey}:h`, { limit: perHour, windowMs: 60 * 60_000 });
  if (!rlMin.ok || !rlHr.ok) {
    const retryAfter = Math.max(rlMin.retryAfterMs, rlHr.retryAfterMs);
    return NextResponse.json(
      { error: 'Te veel verzoeken, probeer het later opnieuw.' },
      { status: 429, headers: { 'Retry-After': Math.ceil(retryAfter / 1000).toString() } },
    );
  }

  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) {
    return NextResponse.json({ error: 'Verzoek te groot' }, { status: 413 });
  }

  let parsed: z.infer<typeof bodySchema>;
  try {
    parsed = bodySchema.parse(JSON.parse(raw));
  } catch {
    return NextResponse.json({ error: 'Ongeldig verzoek' }, { status: 400 });
  }

  // For ollama the "apiKey" is a base URL, so it is an SSRF vector: the server
  // would fetch whatever host the caller names. Only explicitly allow-listed
  // origins are accepted, and the allow-list is empty by default.
  if (parsed.provider === 'ollama') {
    try {
      assertLocalLlmOriginAllowed(parsed.apiKey);
    } catch (e) {
      return NextResponse.json(
        { error: e instanceof Error ? e.message : 'Local LLM origin not allowed' },
        { status: 403 },
      );
    }
  }

  const callBody: LLMProviderRequest = parsed;
  const startTime = Date.now();

  let result: LLMProviderResult;
  try {
    result = await callProvider(callBody);
  } catch (e) {
    const error = e instanceof Error ? e.message : 'Onbekende fout';
    await logUsage(callBody, '', error, Date.now() - startTime, ip === 'unknown' ? null : ip);
    return NextResponse.json({ error }, { status: 502 });
  }

  const durationMs = Date.now() - startTime;
  void logUsage(callBody, result.content, null, durationMs, ip === 'unknown' ? null : ip);

  return NextResponse.json({
    content: result.content,
    tokensInput: result.tokensInput,
    tokensOutput: result.tokensOutput,
    model: result.model,
    provider: callBody.provider,
    durationMs,
  });
}
