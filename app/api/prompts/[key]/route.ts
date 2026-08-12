import { NextRequest, NextResponse } from 'next/server';
import { getPromptFromBrain, KNOWN_PROMPT_KEYS } from '@/lib/promptSource';

// Serves a shared prompt from the brain store to client-side callers
// (visitor chat + browser-side orchestration). Restricted to known keys so it
// can't read arbitrary brain documents. Returns 404 when brain has no value for
// the key — the client then uses its bundled in-code default.
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ key: string }> },
) {
  const { key } = await params;
  if (!(KNOWN_PROMPT_KEYS as readonly string[]).includes(key)) {
    return NextResponse.json({ error: `unknown prompt key: ${key}` }, { status: 404 });
  }
  const prompt = await getPromptFromBrain(key);
  if (prompt == null) {
    return NextResponse.json({ error: `no shared prompt for: ${key}` }, { status: 404 });
  }
  return NextResponse.json(
    { key, prompt },
    { headers: { 'Cache-Control': 'public, max-age=60, stale-while-revalidate=300' } },
  );
}
