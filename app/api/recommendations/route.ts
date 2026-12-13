import { getServerSession } from 'next-auth';
import { NextResponse } from 'next/server';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function ageOn(date: Date, now = new Date()) {
  let age = now.getFullYear() - date.getFullYear();
  if (now.getMonth() < date.getMonth() || (now.getMonth() === date.getMonth() && now.getDate() < date.getDate())) age--;
  return age;
}
function strings(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
}
function ageOnlyDate(age: number) {
  const date = new Date();
  date.setFullYear(date.getFullYear() - age);
  return date.toISOString();
}

/**
 * Explainable, feedback-aware hybrid ranking.
 * This is a cold-start recommender with online preference adaptation, not a trained ML model.
 * Explicit likes/passes tune interest affinity; hard safety and preference filters run first.
 */
export async function GET() {
  const session = await getServerSession(authOptions);
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });

  try {
    const me = await prisma.user.findUnique({
      where: { id: userId },
      include: { preferences: true, interests: { include: { interest: { select: { name: true, category: true } } } } },
    });
    if (!me || !me.dateOfBirth) return NextResponse.ֻǱ˞