import { getServerSession } from 'next-auth';
import { NextResponse } from 'next/server';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function isAdmin() {
  const session = await getServerSession(authOptions);
  const allow = (process.env.ADMIN_EMAILS ?? '').split(',').map((value) => value.trim().toLowerCase()).filter(Boolean);
  return Boolean(session?.user?.id && session.user.email && allow.includes(session.user.email.trim().toLowerCase()));
}

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  const users = await prisma.user.findMany({
    where: { isVerified: false }, take: 150, orderBy: { updatedAt: 'desc' },
    select: { id: true, fullName: true, email: true, city: true, profileCompletion: true, verificationRequest: true },
  });
  const requests = users.filter((user) => (user.verificationRequest as { status?: string } | null)?.status === 'pending');
  return NextResponse.json({ requests }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function PATCH(request: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  try {
    const body = await request.json();
    const id = typeof body.id === 'string' ? body.id : '';
    const action = body.action;
    if (!id || !['approve', 'reject'].includes(action)) return NextResponse.json({ error: 'Choose a valid request and action.' }, { status: 400 });
    const user = await prisma.user.findUnique({ where: { id }, select: { verificationRequest: true } });
    const current = user?.verificationRequest as { status?: string; submittedAt?: string } | null;
    if (!user || current?.status !== 'pending') return NextResponse.json({ error: 'This request is no longer pending.' }, { status: 409 });
    const approved = action === 'approve';
    await prisma.user.update({
      where: { id },
      data: {
        isVerified: approved,
        verificationBadges: approved ? ['profile-reviewed'] : [],
        verificationRequest: { ...current, status: approved ? 'approved' : 'rejected', reviewedAt: new Date().toISOString() },
      },
    });
    return NextResponse.json({ success: true, status: approved ? 'approved' : 'rejected' });
  } catch (error) {
    console.error('Admin profile review failed:', error);
    return NextResponse.json({ error: 'Could not update this request.' }, { status: 500 });
  }
}
