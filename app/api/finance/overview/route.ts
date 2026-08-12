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
      select: { id: true, budget: true },
    });

    if (!company) {
      return NextResponse.json({ error: 'Bedrijf niet gevonden' }, { status: 404 });
    }

    // Get project costs
    const projects = await db.project.findMany({
      where: { companyId: company.id },
      select: {
        id: true,
        name: true,
        status: true,
        budgetAllocated: true,
        budgetSpent: true,
      },
    });

    const totalAllocated = projects.reduce(
      (sum: number, p: (typeof projects)[number]) => sum + Number(p.budgetAllocated),
      0,
    );
    const totalSpent = projects.reduce(
      (sum: number, p: (typeof projects)[number]) => sum + Number(p.budgetSpent),
      0,
    );

    // Get department costs from API usage
    const departmentCosts = await db.apiUsage.groupBy({
      by: ['departmentId'],
      where: { companyId: company.id },
      _sum: {
        cost: true,
        tokensInput: true,
        tokensOutput: true,
      },
    });

    // Get API usage by provider
    const providerUsage = await db.apiUsage.groupBy({
      by: ['llmProvider'],
      where: { companyId: company.id },
      _sum: {
        cost: true,
        tokensInput: true,
        tokensOutput: true,
      },
      _count: true,
    });

    // Get recent API usage (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const recentUsage = await db.apiUsage.aggregate({
      where: {
        companyId: company.id,
        createdAt: { gte: thirtyDaysAgo },
      },
      _sum: {
        cost: true,
        tokensInput: true,
        tokensOutput: true,
      },
      _count: true,
    });

    return NextResponse.json({
      budget: Number(company.budget),
      totalAllocated,
      totalSpent,
      remaining: Number(company.budget) - totalSpent,
      projects: projects.map((p: (typeof projects)[number]) => ({
        ...p,
        budgetAllocated: Number(p.budgetAllocated),
        budgetSpent: Number(p.budgetSpent),
      })),
      departmentCosts: departmentCosts.map((d: (typeof departmentCosts)[number]) => ({
        departmentId: d.departmentId,
        totalCost: Number(d._sum.cost ?? 0),
        tokensInput: d._sum.tokensInput ?? 0,
        tokensOutput: d._sum.tokensOutput ?? 0,
      })),
      providerUsage: providerUsage.map((p: (typeof providerUsage)[number]) => ({
        provider: p.llmProvider,
        totalCost: Number(p._sum.cost ?? 0),
        tokensInput: p._sum.tokensInput ?? 0,
        tokensOutput: p._sum.tokensOutput ?? 0,
        callCount: p._count,
      })),
      last30Days: {
        totalCost: Number(recentUsage._sum.cost ?? 0),
        tokensInput: recentUsage._sum.tokensInput ?? 0,
        tokensOutput: recentUsage._sum.tokensOutput ?? 0,
        callCount: recentUsage._count,
      },
    });
  } catch (error) {
    console.error('Finance overview error:', error);
    return NextResponse.json(
      { error: 'Er is iets misgegaan' },
      { status: 500 },
    );
  }
}
