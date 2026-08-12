import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { getUserFromToken } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    const user = await getUserFromToken(request);
    if (!user) {
      return NextResponse.json({ error: 'Niet geautoriseerd' }, { status: 401 });
    }

    const company = await db.company.findFirst({
      where: { ownerId: user.id },
      include: {
        departments: {
          include: {
            bobbetjes: true,
          },
          orderBy: { type: 'asc' },
        },
        projects: {
          where: {
            status: {
              notIn: ['completed', 'cancelled'],
            },
          },
          include: {
            tasks: {
              include: {
                bobbetje: {
                  select: { id: true, name: true, mood: true },
                },
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!company) {
      return NextResponse.json({ error: 'Bedrijf niet gevonden' }, { status: 404 });
    }

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        displayName: user.displayName,
        subscription: user.subscription,
        totalProjects: user.totalProjects,
        totalRevenue: Number(user.totalRevenue),
        achievements: user.achievements,
      },
      company: {
        id: company.id,
        name: company.name,
        level: company.level,
        experience: company.experience,
        budget: Number(company.budget),
        reputation: company.reputation,
        buildingLayout: company.buildingLayout,
        buildingLevel: company.buildingLevel,
        upgrades: company.upgrades,
      },
      departments: company.departments,
      activeProjects: company.projects,
    });
  } catch (error) {
    console.error('Game state error:', error);
    return NextResponse.json(
      { error: 'Er is iets misgegaan' },
      { status: 500 },
    );
  }
}
