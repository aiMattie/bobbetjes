import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import db from '@/lib/db';
import { getUserFromToken } from '@/lib/auth';

const sendMessageSchema = z.object({
  content: z.string().min(1).max(10000),
  departmentId: z.string().uuid().optional(),
  bobbetjeId: z.string().uuid().optional(),
});

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ projectId: string }> },
) {
  try {
    const user = await getUserFromToken(request);
    if (!user) {
      return NextResponse.json({ error: 'Niet geautoriseerd' }, { status: 401 });
    }

    const { projectId } = await params;

    // Verify project ownership
    const project = await db.project.findUnique({
      where: { id: projectId },
      select: { companyId: true },
    });

    if (!project) {
      return NextResponse.json({ error: 'Project niet gevonden' }, { status: 404 });
    }

    const company = await db.company.findFirst({
      where: { id: project.companyId, ownerId: user.id },
      select: { id: true },
    });

    if (!company) {
      return NextResponse.json({ error: 'Niet geautoriseerd' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const limit = Math.min(parseInt(searchParams.get('limit') ?? '50'), 100);
    const cursor = searchParams.get('cursor');

    const messages = await db.message.findMany({
      where: {
        projectId,
        ...(cursor ? { createdAt: { lt: new Date(cursor) } } : {}),
      },
      include: {
        bobbetje: {
          select: { id: true, name: true, mood: true },
        },
        department: {
          select: { id: true, type: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    return NextResponse.json({
      messages: messages.reverse(),
      nextCursor: messages.length === limit ? messages[0]?.createdAt?.toISOString() : null,
    });
  } catch (error) {
    console.error('Messages GET error:', error);
    return NextResponse.json(
      { error: 'Er is iets misgegaan' },
      { status: 500 },
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ projectId: string }> },
) {
  try {
    const user = await getUserFromToken(request);
    if (!user) {
      return NextResponse.json({ error: 'Niet geautoriseerd' }, { status: 401 });
    }

    const { projectId } = await params;

    // Verify project ownership
    const project = await db.project.findUnique({
      where: { id: projectId },
      select: { companyId: true },
    });

    if (!project) {
      return NextResponse.json({ error: 'Project niet gevonden' }, { status: 404 });
    }

    const company = await db.company.findFirst({
      where: { id: project.companyId, ownerId: user.id },
      select: { id: true },
    });

    if (!company) {
      return NextResponse.json({ error: 'Niet geautoriseerd' }, { status: 403 });
    }

    const body = await request.json();
    const parsed = sendMessageSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Ongeldige invoer', details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const { content, departmentId, bobbetjeId } = parsed.data;

    // Store the user's message
    const userMessage = await db.message.create({
      data: {
        projectId,
        departmentId,
        bobbetjeId,
        role: 'user',
        content,
      },
    });

    // Mock AI response (will be replaced by LLM router integration)
    const aiResponse = await db.message.create({
      data: {
        projectId,
        departmentId,
        bobbetjeId,
        role: 'assistant',
        content: `Begrepen, directeur! Ik ga aan de slag met: "${content.slice(0, 100)}${content.length > 100 ? '...' : ''}"`,
        llmProvider: 'mock',
        tokensUsed: 0,
        cost: 0,
      },
    });

    return NextResponse.json(
      { userMessage, aiResponse },
      { status: 201 },
    );
  } catch (error) {
    console.error('Messages POST error:', error);
    return NextResponse.json(
      { error: 'Er is iets misgegaan' },
      { status: 500 },
    );
  }
}
