import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import db from '@/lib/db';
import { getUserFromToken } from '@/lib/auth';

const updateTaskSchema = z.object({
  title: z.string().min(1).max(500).optional(),
  description: z.string().optional(),
  status: z.enum(['backlog', 'todo', 'in_progress', 'review', 'done']).optional(),
  bobbetjeId: z.string().uuid().nullable().optional(),
  sprint: z.number().int().min(0).optional(),
  storyPoints: z.number().int().min(1).max(13).optional(),
  priority: z.number().int().min(0).max(5).optional(),
  userStory: z.string().optional(),
  acceptanceCriteria: z.array(z.string()).optional(),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await getUserFromToken(request);
    if (!user) {
      return NextResponse.json({ error: 'Niet geautoriseerd' }, { status: 401 });
    }

    const { id } = await params;

    // Verify task ownership through project -> company -> owner
    const task = await db.task.findUnique({
      where: { id },
      include: {
        project: {
          select: { companyId: true },
        },
      },
    });

    if (!task) {
      return NextResponse.json({ error: 'Taak niet gevonden' }, { status: 404 });
    }

    const company = await db.company.findFirst({
      where: { id: task.project.companyId, ownerId: user.id },
      select: { id: true },
    });

    if (!company) {
      return NextResponse.json({ error: 'Niet geautoriseerd' }, { status: 403 });
    }

    const body = await request.json();
    const parsed = updateTaskSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Ongeldige invoer', details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const data: Record<string, unknown> = { ...parsed.data };

    // Set timestamps based on status changes
    if (parsed.data.status === 'in_progress' && task.status !== 'in_progress') {
      data.startedAt = new Date();
    }
    if (parsed.data.status === 'done' && task.status !== 'done') {
      data.completedAt = new Date();
    }

    const updated = await db.task.update({
      where: { id },
      data,
      include: {
        bobbetje: {
          select: { id: true, name: true, mood: true },
        },
      },
    });

    return NextResponse.json({ task: updated });
  } catch (error) {
    console.error('Task PATCH error:', error);
    return NextResponse.json(
      { error: 'Er is iets misgegaan' },
      { status: 500 },
    );
  }
}
