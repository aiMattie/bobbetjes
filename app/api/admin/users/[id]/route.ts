import { NextRequest, NextResponse } from 'next/server';
import db from '@/lib/db';
import { requireSuperAdmin } from '@/lib/adminAuth';
import bcrypt from 'bcryptjs';

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireSuperAdmin(request);
  if ('error' in auth) return auth.error;

  const { id } = await params;
  const body = await request.json();
  const { email, password, displayName, role, subscription } = body;

  const existing = await db.user.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: 'Gebruiker niet gevonden' }, { status: 404 });
  }

  // Check email uniqueness if changing email
  if (email && email !== existing.email) {
    const emailTaken = await db.user.findUnique({ where: { email } });
    if (emailTaken) {
      return NextResponse.json({ error: 'Email is al in gebruik' }, { status: 409 });
    }
  }

  const data: Record<string, unknown> = {};
  if (email) data.email = email;
  if (displayName) data.displayName = displayName;
  if (role) data.role = role;
  if (subscription) data.subscription = subscription;
  if (password) data.passwordHash = await bcrypt.hash(password, 10);

  const user = await db.user.update({
    where: { id },
    data,
    select: {
      id: true,
      email: true,
      displayName: true,
      role: true,
      subscription: true,
      totalProjects: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  return NextResponse.json({ user });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireSuperAdmin(request);
  if ('error' in auth) return auth.error;

  const { id } = await params;

  // Prevent self-deletion
  if (id === auth.user.id) {
    return NextResponse.json({ error: 'Je kunt jezelf niet verwijderen' }, { status: 400 });
  }

  const existing = await db.user.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: 'Gebruiker niet gevonden' }, { status: 404 });
  }

  await db.user.delete({ where: { id } });

  return NextResponse.json({ success: true });
}
