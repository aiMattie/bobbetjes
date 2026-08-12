// Cloudflare Pages Function — serves a shared prompt from the brain store to the
// public (static) bobbetjes.nl build. Mirrors app/api/prompts/[key]/route.ts but
// runs on the edge with BRAIN_URL / BRAIN_API_TOKEN provided as Pages env/secrets.
// Restricted to known keys so it can't read arbitrary brain documents.

interface Env {
  BRAIN_URL: string;
  BRAIN_API_TOKEN: string;
}

const KNOWN_PROMPT_KEYS = [
  'bobbette-intake',
  'sophie-sales',
  'orchestrator-intake',
  'orchestrator-github',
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
];

function json(body: unknown, status = 200, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', ...extra },
  });
}

export const onRequestGet: PagesFunction<Env> = async (ctx) => {
  const key = String(ctx.params.key);
  if (!KNOWN_PROMPT_KEYS.includes(key)) {
    return json({ error: `unknown prompt key: ${key}` }, 404);
  }
  const { BRAIN_URL, BRAIN_API_TOKEN } = ctx.env;
  if (!BRAIN_URL || !BRAIN_API_TOKEN) {
    return json({ error: 'brain not configured' }, 404);
  }
  try {
    const res = await fetch(
      `${BRAIN_URL}/api/departments/bobbetjes/prompts/${encodeURIComponent(key)}`,
      { headers: { Authorization: `Bearer ${BRAIN_API_TOKEN}` } },
    );
    if (res.ok) {
      const doc = (await res.json()) as { content?: string };
      const prompt = doc.content?.trim();
      if (prompt) {
        return json(
          { key, prompt },
          200,
          { 'cache-control': 'public, max-age=60, stale-while-revalidate=300' },
        );
      }
    }
  } catch {
    // fall through
  }
  // No shared value — the client falls back to its bundled in-code default.
  return json({ error: `no shared prompt for: ${key}` }, 404);
};
