import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';

import { getUserFromToken } from '@/lib/auth';
import { saveProjectCredential, getProjectCredentials } from '@/lib/credentials';

const credentialSchema = z.object({
  label: z.string().min(1).max(200),
  loginUrl: z.string().url().max(500),
  username: z.string().min(1).max(200),
  password: z.string().min(1).max(500),
});

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await getUserFromToken(request);
    if (!user) {
      return NextResponse.json({ error: 'Niet geautoriseerd' }, { status: 401 });
    }

    const { id: projectId } = await params;
    const credentials = await getProjectCredentials(projectId);

    return NextResponse.json(
      credentials.map((c) => ({
        id: c.id,
        label: c.label,
        loginUrl: c.loginUrl,
        username: c.username,
      })),
    );
  } catch (error) {
    console.error('Credential list error:', error);
    return NextResponse.json(
      { error: 'Credentials ophalen mislukt' },
      { status: 500 },
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await getUserFromToken(request);
    if (!user) {
      return NextResponse.json({ error: 'Niet geautoriseerd' }, { status: 401 });
    }

    const { id: projectId } = await params;
    const body = credentialSchema.safeParse(await request.json());
    if (!body.success) {
      return NextResponse.json(
        { error: 'Ongeldige invoer', details: body.error.flatten() },
        { status: 400 },
      );
    }

    const id = await saveProjectCredential(projectId, body.data);
    return NextResponse.json({ id });
  } catch (error) {
    console.error('Credential save error:', error);
    return NextResponse.json(
      { error: 'Credential opslaan mislukt' },
      { status: 500 },
    );
  }
}
