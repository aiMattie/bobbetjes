import { NextRequest, NextResponse } from 'next/server';
import { registrationOpen } from '@/lib/env';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import db from '@/lib/db';
import { rateLimit, getClientIp } from '@/lib/security';

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  displayName: z.string().min(1).max(100),
});

const DUTCH_NAMES = [
  'Piet', 'Jan', 'Kees', 'Henk', 'Bram', 'Daan', 'Sem', 'Luuk',
  'Thijs', 'Stijn', 'Sanne', 'Emma', 'Lotte', 'Fleur', 'Noor',
];

function pickNames(count: number): string[] {
  const shuffled = [...DUTCH_NAMES].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

export async function POST(request: NextRequest) {
  // Closed by default: an instance someone spun up to try the game should not
  // silently accept sign-ups from the internet.
  if (!registrationOpen()) {
    return NextResponse.json(
      { error: 'Registratie is uitgeschakeld op deze server' },
      { status: 403 },
    );
  }

  const ip = getClientIp(request);
  const rl = rateLimit(`register:${ip}`, { limit: 5, windowMs: 60 * 60_000 });
  if (!rl.ok) {
    return NextResponse.json(
      { error: 'Te veel registratiepogingen, probeer het later opnieuw.' },
      { status: 429 },
    );
  }

  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Ongeldige invoer', details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const { email, password, displayName } = parsed.data;

    const existing = await db.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: 'Er bestaat al een account met dit e-mailadres' },
        { status: 409 },
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const bobbetjeNames = pickNames(2);

    const user = await db.user.create({
      data: {
        email,
        passwordHash,
        displayName,
        companies: {
          create: {
            name: `${displayName}'s Bedrijf`,
            departments: {
              create: {
                type: 'sales',
                status: 'active',
                activatedAt: new Date(),
                bobbetjes: {
                  create: bobbetjeNames.map((name) => ({
                    name,
                    mood: 'happy',
                  })),
                },
              },
            },
          },
        },
      },
      select: {
        id: true,
        email: true,
        displayName: true,
        subscription: true,
        createdAt: true,
      },
    });

    return NextResponse.json({ user }, { status: 201 });
  } catch (error) {
    console.error('Register error:', error);
    return NextResponse.json(
      { error: 'Er is iets misgegaan bij het registreren' },
      { status: 500 },
    );
  }
}
