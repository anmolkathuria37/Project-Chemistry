import { getServerSession } from 'next-auth';
import { NextResponse } from 'next/server';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function ageOn(date: Date) {
  const now = new Date();
  let age = now.getFullYear() - date.getFullYear();
  if (now.getMonth() < date.getMonth() || (now.getMonth() === date.getMonth() && now.getDate() < date.getDate())) age--;
  return age;
}

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  const user = await prisma.user.findUnique({ where: { id: session.user.id }, select: { isVerified: true, verificationRequest: true } });
  return NextResponse.json({ isVerified: user?.isVerified ?? false, request: user?.verificationRequest ?? null }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function POST() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  const user = await prisma.user.findUnique({ where: { id: session.user.id }, select: { isVerified: true, dateOfBirth: true, verificationRequest: true } });
  if (!user?.dateOfBirth || ageOn(user.dateOfBirth) < 18) return NextResponse.json({ error: 'Profile review requests are available to adult accounts only.' }, { status: 403 });
  if (user.isVerified) return NextResponse.json({ error: 'Your profile is already reviewed.' }, { status: 409 });
  const existing = user.verificationRequest as { status?: string } | null;
  if (existing?.status === 'pending') return NextResponse.json({ error: 'Your profile review is already pending.' }, { status: 409 });
  await prisma.user.update({ where: { id: session.user.id }, data: { verificationRequest: { status: 'pending', submittedAt: new Date().toISOString(), method: 'manual-profile-review' } } });
  return NextResponse.json({ success: true, request: { status: 'pending' } }, { status: 201, headers: { 'Cache-Control': 'no-store' } });
}
