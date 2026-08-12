import { NextRequest, NextResponse } from 'next/server';
import { createRepo } from '@/lib/github';
import { requireGitHubAccess } from '@/lib/github.auth';

export async function POST(request: NextRequest) {
  const access = await requireGitHubAccess(request, 'create-repo', 5);
  if ('error' in access) return access.error;

  const body = await request.json();
  const { name, org } = body as { name: string; org?: string };

  if (!name || typeof name !== 'string' || name.trim().length === 0) {
    return NextResponse.json(
      { error: 'Repository naam is verplicht' },
      { status: 400 },
    );
  }

  // Validate repo name: alphanumeric, hyphens, underscores, dots
  const sanitized = name.trim();
  if (!/^[a-zA-Z0-9._-]+$/.test(sanitized)) {
    return NextResponse.json(
      { error: 'Ongeldige repository naam. Gebruik alleen letters, cijfers, streepjes, underscores en punten.' },
      { status: 400 },
    );
  }

  try {
    // The caller's own token — never a server-wide GITHUB_TOKEN, which would
    // create repositories under the operator's account for anonymous callers.
    const result = await createRepo(sanitized, access.token, org || undefined);
    return NextResponse.json(result);
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : 'Repository aanmaken mislukt';

    if (errMsg.includes('422')) {
      return NextResponse.json(
        { error: 'Een repository met deze naam bestaat al. Kies een andere naam.' },
        { status: 422 },
      );
    }

    if (errMsg.includes('403')) {
      return NextResponse.json(
        { error: 'Geen toegang om een repository aan te maken in deze organisatie.' },
        { status: 403 },
      );
    }

    return NextResponse.json({ error: errMsg }, { status: 500 });
  }
}
