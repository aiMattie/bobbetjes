import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { getUserFromToken } from '@/lib/auth';

type DepartmentType =
  | 'sales' | 'product_owner' | 'scrum_master' | 'design'
  | 'developer' | 'qa' | 'devops' | 'marketing'
  | 'hr' | 'legal' | 'finance' | 'support'
  | 'data_analytics' | 'project_management' | 'rd' | 'documentation'
  | 'directie';

const DUTCH_NAMES = [
  'Piet', 'Jan', 'Kees', 'Henk', 'Bram', 'Daan', 'Sem', 'Luuk',
  'Thijs', 'Stijn', 'Sanne', 'Emma', 'Lotte', 'Fleur', 'Noor',
  'Mila', 'Tess', 'Julia', 'Sophie', 'Lisa',
];

function pickNames(count: number): string[] {
  const shuffled = [...DUTCH_NAMES].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

function getDefaultBobbetjeCount(type: DepartmentType): number {
  switch (type) {
    case 'developer':
    case 'qa':
    case 'design':
      return 2;
    default:
      return 1;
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

    const { id } = await params;

    const department = await db.department.findUnique({
      where: { id },
      include: { company: { select: { ownerId: true } } },
    });

    if (!department) {
      return NextResponse.json({ error: 'Afdeling niet gevonden' }, { status: 404 });
    }

    if (department.company.ownerId !== user.id) {
      return NextResponse.json({ error: 'Niet geautoriseerd' }, { status: 403 });
    }

    if (department.status === 'active') {
      return NextResponse.json({ error: 'Afdeling is al actief' }, { status: 400 });
    }

    const bobbetjeCount = getDefaultBobbetjeCount(department.type);
    const names = pickNames(bobbetjeCount);

    const updated = await db.department.update({
      where: { id },
      data: {
        status: 'active',
        activatedAt: new Date(),
        bobbetjes: {
          create: names.map((name) => ({
            name,
            mood: 'happy',
          })),
        },
      },
      include: {
        bobbetjes: true,
      },
    });

    return NextResponse.json({ department: updated });
  } catch (error) {
    console.error('Department activate error:', error);
    return NextResponse.json(
      { error: 'Er is iets misgegaan' },
      { status: 500 },
    );
  }
}
