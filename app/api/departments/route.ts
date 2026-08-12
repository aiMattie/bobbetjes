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
      select: { id: true },
    });

    if (!company) {
      return NextResponse.json({ error: 'Bedrijf niet gevonden' }, { status: 404 });
    }

    const departments = await db.department.findMany({
      where: { companyId: company.id },
      include: {
        bobbetjes: true,
      },
      orderBy: { type: 'asc' },
    });

    return NextResponse.json({ departments });
  } catch (error) {
    console.error('Departments GET error:', error);
    return NextResponse.json(
      { error: 'Er is iets misgegaan' },
      { status: 500 },
    );
  }
}
