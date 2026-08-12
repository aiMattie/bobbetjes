// lib/promptSource.ts — runtime prompt resolver shared by both bobbetjes instances.
//
// Prompts can be served from an optional remote store so several instances of
// the app share one source and never drift. Unset BRAIN_URL and every prompt
// falls back to the in-code default — the remote store is never required.
//
// Two entry points:
//   • getPromptFromBrain(key)        — server-only; brain fetch + cache, or null.
//   • loadPrompt(key, fallback)      — universal:
//       - server: brain (cached) ?? in-code fallback.
//       - client: our /api/prompts/<key> route (which hits brain) ?? fallback.
//
// Static prompts are stored verbatim in brain. Prompts with dynamic parts (the
// orchestrator) are stored as TEMPLATES with {{PLACEHOLDERS}} and interpolated by
// the caller after loading. Edit a prompt once in brain and both instances pick
// it up within the TTL — no redeploy.

const BRAIN_URL = process.env.BRAIN_URL;
const BRAIN_API_TOKEN = process.env.BRAIN_API_TOKEN;
const DEPARTMENT = 'bobbetjes';
const CATEGORY = 'prompts';

const TTL_MS = 5 * 60 * 1000; // 5 min for a real hit
const NEG_TTL_MS = 30 * 1000; // 30s when brain had nothing / was down
const FETCH_TIMEOUT_MS = 3000;

// Allowlist of prompt keys the public /api/prompts route may serve, so it can't
// be used to read arbitrary brain documents. Keep in sync with scripts/seedPrompts.ts.
export const KNOWN_PROMPT_KEYS = [
  // visitor-facing chat
  'bobbette-intake',
  'sophie-sales',
  // orchestration (templates with {{DEPARTMENTS}} / {{TECH_STACK}})
  'orchestrator-intake',
  'orchestrator-github',
  // executors / departments (static)
  'task-executor',
  'github-task',
  'qa-review',
  'decision',
  'clarification-check',
  'pm',
  'design',
  'marketing',
  'docs-general',
  'docs-technical',
  'context-selector',
] as const;

export type PromptKey = (typeof KNOWN_PROMPT_KEYS)[number];

interface CacheEntry {
  value: string | null;
  expires: number;
}
const serverCache = new Map<string, CacheEntry>();

/**
 * Server-only: fetch a prompt from brain (cached). Returns null when brain has
 * no such document or is unreachable. Never throws.
 */
export async function getPromptFromBrain(key: string): Promise<string | null> {
  const now = Date.now();
  const hit = serverCache.get(key);
  if (hit && hit.expires > now) return hit.value;

  if (BRAIN_URL && BRAIN_API_TOKEN) {
    try {
      const res = await fetch(
        `${BRAIN_URL}/api/departments/${DEPARTMENT}/${CATEGORY}/${encodeURIComponent(key)}`,
        {
          headers: { Authorization: `Bearer ${BRAIN_API_TOKEN}` },
          signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
          cache: 'no-store',
        },
      );
      if (res.ok) {
        const doc = (await res.json()) as { content?: string };
        const value = doc.content?.trim() || null;
        serverCache.set(key, { value, expires: now + (value ? TTL_MS : NEG_TTL_MS) });
        return value;
      }
    } catch {
      // network/timeout/parse error — treat as "not available"
    }
  }
  serverCache.set(key, { value: null, expires: now + NEG_TTL_MS });
  return null;
}

// Small client-side cache so executors that run in the browser don't refetch the
// same prompt on every call.
const clientCache = new Map<string, { value: string; expires: number }>();

/**
 * Universal resolver. Returns the shared prompt for `key`, falling back to the
 * supplied in-code default. Safe to call from both server and client code.
 */
export async function loadPrompt(key: string, fallback: string): Promise<string> {
  if (typeof window !== 'undefined') {
    const now = Date.now();
    const hit = clientCache.get(key);
    if (hit && hit.expires > now) return hit.value;
    try {
      const res = await fetch(`/api/prompts/${encodeURIComponent(key)}`);
      if (res.ok) {
        const data = (await res.json()) as { prompt?: string };
        if (data.prompt) {
          clientCache.set(key, { value: data.prompt, expires: now + TTL_MS });
          return data.prompt;
        }
      }
    } catch {
      /* fall through to fallback */
    }
    clientCache.set(key, { value: fallback, expires: now + NEG_TTL_MS });
    return fallback;
  }
  return (await getPromptFromBrain(key)) ?? fallback;
}

/**
 * Convenience for templated prompts: load the template (brain or fallback) and
 * substitute {{KEY}} placeholders from `vars`.
 */
export async function loadPromptTemplate(
  key: string,
  fallback: string,
  vars: Record<string, string>,
): Promise<string> {
  let out = await loadPrompt(key, fallback);
  for (const [name, value] of Object.entries(vars)) {
    out = out.replaceAll(`{{${name}}}`, value);
  }
  return out;
}

/** Drop cached prompts (server + client) — e.g. after editing a prompt in brain. */
export function clearPromptCache(): void {
  serverCache.clear();
  clientCache.clear();
}

/** Back-compat: brain (cached) ?? fallback, server-side. */
export async function getPrompt(key: string, fallback: string): Promise<string> {
  return (await getPromptFromBrain(key)) ?? fallback;
}
