import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import db from '@/lib/db';
import { getUserFromToken } from '@/lib/auth';

const createTaskSchema = z.object({
  title: z.string().min(1).max(500),
  description: z.string().optional(),
  sprint: z.number().int().min(0).optional(),
  storyPoints: z.number().int().min(1).max(13).optional(),
  priority: z.number().int().min(0).max(5).optional(),
  userStory: z.string().optional(),
  acceptanceCriteria: z.array(z.string()).optional(),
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

    const tasks = await db.task.findMany({
      where: { projectId },
      include: {
        bobbetje: {
          select: { id: true, name: true, mood: true },
        },
      },
      orderBy: [{ priority: 'desc' }, { createdAt: 'desc' }],
    });

    return NextResponse.json({ tasks });
  } catch (error) {
    console.error('Tasks GET error:', error);
    return NextResponse.json(
      { error: 'Er is iets misgegaan' },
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
    const parsed = createTaskSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Ongeldige invoer', details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const { title, description, sprint, storyPoints, priority, userStory, acceptanceCriteria } =
      parsed.data;

    const task = await db.task.create({
      data: {
        projectId,
        title,
        description,
        sprint: sprint ?? 0,
        storyPoints: storyPoints ?? 1,
        priority: priority ?? 0,
        userStory,
        acceptanceCriteria: acceptanceCriteria ?? [],
        status: 'backlog',
      },
    });

    return NextResponse.json({ task }, { status: 201 });
  } catch (error) {
    console.error('Tasks POST error:', error);
    return NextResponse.json(
      { error: 'Er is iets misgegaan' },
      { status: 500 },
    );
  }
}
