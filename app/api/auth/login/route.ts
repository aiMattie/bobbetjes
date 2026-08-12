import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import db from '@/lib/db';
import { createToken } from '@/lib/auth';
import { rateLimit, getClientIp } from '@/lib/security';

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

// Pre-computed bcrypt hash used to equalize timing when the email does not
// exist. Cost 12 matches registration so the dummy comparison takes the same
// time as a real one.
const DUMMY_HASH = '$2a$12$C9KxQv4l5E0H8o0Lp3Zc6O9m3z1XrYw3hV4uJ2u8v6yZk1F8cBhZu';

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request);
    const rl = rateLimit(`login:${ip}`, { limit: 10, windowMs: 60_000 });
    if (!rl.ok) {
      return NextResponse.json(
        { error: 'Te veel pogingen, probeer het later opnieuw.' },
        { status: 429 },
      );
    }

    const body = await request.json();
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Ongeldige invoer', details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const { email, password } = parsed.data;

    const user = await db.user.findUnique({ where: { email } });
    // Always run bcrypt to equalize timing regardless of user existence.
    const hashToCompare = user?.passwordHash ?? DUMMY_HASH;
    const valid = await bcrypt.compare(password, hashToCompare);

    if (!user || !valid) {
      return NextResponse.json(
        { error: 'Ongeldig e-mailadres of wachtwoord' },
        { status: 401 },
      );
    }

    const token = await createToken(user.id, user.email);

    const response = NextResponse.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        displayName: user.displayName,
        subscription: user.subscription,
        createdAt: user.createdAt,
      },
    });

    // Set auth cookie for middleware-based route protection
    response.cookies.set('bobbetjes_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60, // 7 days, matching JWT expiry
      path: '/',
    });

    return response;
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json(
      { error: 'Er is iets misgegaan bij het inloggen' },
      { status: 500 },
    );
  }
}
