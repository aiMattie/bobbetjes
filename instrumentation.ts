// Next.js runs this once per server start, before the first request.
// Configuration problems surface here instead of halfway through a user flow.

export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;

  const { validateEnv } = await import('@/lib/env');
  validateEnv();
}
