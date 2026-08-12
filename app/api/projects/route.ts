import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import db from '@/lib/db';
import { getUserFromToken } from '@/lib/auth';

const taskSchema = z.object({
  title: z.string().min(1).max(500),
  description: z.string().optional(),
  sprint: z.number().int().min(0).optional(),
  storyPoints: z.number().int().min(1).max(13).optional(),
  priority: z.number().int().min(0).max(5).optional(),
  userStory: z.string().optional(),
  acceptanceCriteria: z.array(z.string()).optional(),
});

const createProjectSchema = z.object({
  name: z.string().min(1).max(200),
  description: z.string().optional(),
  requirements: z.array(z.string()).optional(),
  budgetAllocated: z.number().min(0).optional(),
  deadline: z.string().datetime().optional(),
  sourceType: z.enum(['intake', 'github', 'slack', 'local']).optional(),
  githubUrl: z.string().optional(),
  githubOwner: z.string().optional(),
  githubRepo: z.string().optional(),
  githubBranch: z.string().optional(),
  clonePath: z.string().optional(),
  tasks: z.array(taskSchema).optional(),
});

export async function GET(request: NextRequest) {
  try {
    const user = await getUserFromToken(request);
    if (!user) {
      return NextResponse.json({ error: 'Niet geautoriseerd' }, { status: 401 });
    }

    const company = await db.company.findFirst({
      where: { ownerId: user.id },
      select: { id: true },
    });

    if (!company) {
      return NextResponse.json({ projects: [] });
    }

    const projects = await db.project.findMany({
      where: { companyId: company.id },
      include: { tasks: { orderBy: { createdAt: 'asc' } } },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ projects });
  } catch (error) {
    console.error('Projects GET error:', error);
    return NextResponse.json(
      { error: 'Er is iets misgegaan' },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getUserFromToken(request);
    if (!user) {
      return NextResponse.json({ error: 'Niet geautoriseerd' }, { status: 401 });
    }

    let company = await db.company.findFirst({
      where: { ownerId: user.id },
      select: { id: true },
    });

    if (!company) {
      company = await db.company.create({
        data: {
          ownerId: user.id,
          name: `${user.displayName}'s Bedrijf`,
        },
        select: { id: true },
      });
    }

    const body = await request.json();
    const parsed = createProjectSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Ongeldige invoer', details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const {
      name, description, requirements, budgetAllocated, deadline,
      sourceType, githubUrl, githubOwner, githubRepo, githubBranch, clonePath,
      tasks,
    } = parsed.data;

    // Prevent duplicate projects with the same name
    const existing = await db.project.findFirst({
      where: { companyId: company.id, name },
      select: { id: true, name: true },
    });

    if (existing) {
      return NextResponse.json({ project: existing }, { status: 200 });
    }

    const project = await db.project.create({
      data: {
        companyId: company.id,
        name,
        description,
        requirements: requirements ?? [],
        budgetAllocated: budgetAllocated ?? 0,
        deadline: deadline ? new Date(deadline) : undefined,
        status: tasks && tasks.length > 0 ? 'planning' : 'intake',
        sourceType: sourceType ?? 'intake',
        githubUrl,
        githubOwner,
        githubRepo,
        githubBranch,
        clonePath,
        ...(tasks && tasks.length > 0
          ? {
              tasks: {
                create: tasks.map((t) => ({
                  title: t.title,
                  description: t.description,
                  sprint: t.sprint ?? 0,
                  storyPoints: t.storyPoints ?? 1,
                  priority: t.priority ?? 0,
                  userStory: t.userStory,
                  acceptanceCriteria: t.acceptanceCriteria ?? [],
                  status: 'backlog',
                })),
              },
            }
          : {}),
      },
      include: { tasks: true },
    });

    return NextResponse.json({ project }, { status: 201 });
  } catch (error) {
    console.error('Projects POST error:', error);
    return NextResponse.json(
      { error: 'Er is iets misgegaan' },
      { status: 500 },
    );
  }
}
