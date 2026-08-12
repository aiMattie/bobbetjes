import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';

/**
 * Public (no auth) endpoint to fetch a project + tasks by ID.
 * Used by the deep link page to hydrate the store when a project
 * was created server-side (e.g. from Slack) and isn't in localStorage.
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;

    const project = await db.project.findUnique({
      where: { id },
      include: {
        tasks: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!project) {
      return NextResponse.json({ error: 'Project niet gevonden' }, { status: 404 });
    }

    return NextResponse.json({
      project: {
        id: project.id,
        companyId: project.companyId,
        name: project.name,
        description: project.description ?? '',
        status: project.status,
        currentSprint: 0,
        totalSprints: null,
        budgetAllocated: null,
        budgetSpent: 0,
        clientRating: null,
        bugsTotal: 0,
        bugsResolved: 0,
        sourceType: project.sourceType,
        tasks: project.tasks.map((t) => ({
          id: t.id,
          projectId: t.projectId,
          bobbetjeId: t.bobbetjeId,
          title: t.title,
          description: t.description,
          status: t.status,
          sprint: t.sprint,
          storyPoints: t.storyPoints,
          priority: t.priority,
          userStory: t.userStory,
        })),
      },
    });
  } catch (error) {
    console.error('Public project GET error:', error);
    return NextResponse.json(
      { error: 'Er is iets misgegaan' },
      { status: 500 },
    );
  }
}
