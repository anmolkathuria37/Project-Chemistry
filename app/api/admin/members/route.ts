import { getServerSession } from 'next-auth';
import { NextResponse } from 'next/server';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function requireAdmin() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return false;
  const allowed = (process.env.ADMIN_EMAILS ?? '').split(',').map((value) => value.trim().toLowerCase()).filter(Boolean);
  const email = session.user.email?.trim().toLowerCase();
  return Boolean(email && allowed.includes(email));
}

export async function GET() {
  if (!(await requireAdmin())) return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  try {
    const users = await prisma.user.findMany({
      take: 100,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true, fullName: true, email: true, gender: true, city: true,
        profileCompletion: true, onboardingCompleted: true, isVerified: true, createdAt: true,
      },
    });
    return NextResponse.json({ users }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('Admin member list failed:', error);
    return NextResponse.json({ error: 'Could not load members.' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  if (!(await requireAdmin())) return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  try {
    const body: unknown = await request.json();
    if (!body || typeof body !== 'object' || Array.isArray(body)) return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
    const { id, isVerified } = body as Record<string, unknown>;
    if (typeof id !== 'string' || !id || typeof isVerified !== 'boolean') {
      return NextResponse.json({ error: 'A member ID and verification state are required.' }, { status: 400 });
    }
    const user = await prisma.user.update({
      where: { id },
      data: { isVerified },
      select: { id: true, fullName: true, isVerified: true },
    });
    return NextResponse.json({ user });
  } catch (error) {
    console.error('Admin member update failed:', error);
    return NextResponse.json({ error: 'Could not update member verification.' }, { status: 500 });
  }
}
