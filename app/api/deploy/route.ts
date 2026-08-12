import { NextRequest, NextResponse } from 'next/server';
import { getUserFromToken } from '@/lib/auth';

// ─── Rate Limiting ──────────────────────────────────────────────────────────

const deployRateLimit = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_WINDOW = 60 * 60 * 1000; // 1 hour
const RATE_LIMIT_MAX = 5; // max 5 deploys per IP per hour

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = deployRateLimit.get(ip);
  if (!entry || now > entry.resetAt) {
    deployRateLimit.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW });
    return true;
  }
  if (entry.count >= RATE_LIMIT_MAX) return false;
  entry.count++;
  return true;
}

// ─── Route Handler ──────────────────────────────────────────────────────────

export async function POST(request: NextRequest) {
  // Auth check — only logged-in users can deploy
  const user = await getUserFromToken(request);
  if (!user) {
    return NextResponse.json(
      { error: 'Je moet ingelogd zijn om te deployen' },
      { status: 401 },
    );
  }

  // Check Vercel token is configured
  if (!process.env.VERCEL_TOKEN) {
    return NextResponse.json(
      { error: 'Deployment is niet geconfigureerd' },
      { status: 503 },
    );
  }

  // Rate limit by IP
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
    || request.headers.get('x-real-ip')
    || 'unknown';

  if (!checkRateLimit(ip)) {
    return NextResponse.json(
      { error: 'Te veel deploys — probeer het later opnieuw (max 5 per uur)' },
      { status: 429 },
    );
  }

  try {
    const body = await request.json() as { html?: string; projectName?: string };

    if (!body.html || !body.projectName) {
      return NextResponse.json(
        { error: 'Verplichte velden: html, projectName' },
        { status: 400 },
      );
    }

    // Size check (max 2MB)
    if (body.html.length > 2 * 1024 * 1024) {
      return NextResponse.json(
        { error: 'HTML is te groot (max 2MB)' },
        { status: 413 },
      );
    }

    // Build a clean project slug
    const slug = body.projectName
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 50);

    // Deploy to Vercel
    const queryParams = new URLSearchParams();
    if (process.env.VERCEL_TEAM_ID) {
      queryParams.set('teamId', process.env.VERCEL_TEAM_ID);
    }

    const vercelRes = await fetch(
      `https://api.vercel.com/v13/deployments?${queryParams}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.VERCEL_TOKEN}`,
        },
        body: JSON.stringify({
          name: `bobbetjes-${slug}`,
          files: [
            {
              file: 'index.html',
              data: body.html,
            },
          ],
          projectSettings: {
            framework: null,
          },
          target: 'production',
        }),
      },
    );

    if (!vercelRes.ok) {
      const errText = await vercelRes.text();
      console.error('Vercel deployment failed:', errText);
      return NextResponse.json(
        { error: 'Deployment mislukt — probeer het opnieuw' },
        { status: 502 },
      );
    }

    const data = await vercelRes.json() as { id: string; url: string; readyState: string };

    return NextResponse.json({
      url: `https://${data.url}`,
      deploymentId: data.id,
      status: data.readyState,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Onbekende fout bij deployment';
    console.error('Deploy error:', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
