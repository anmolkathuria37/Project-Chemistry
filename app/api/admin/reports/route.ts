import { getServerSession } from 'next-auth';
import { NextResponse } from 'next/server';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function requireAdmin() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return false;
  const allowlist = (process.env.ADMIN_EMAILS ?? '').split(',').map((x) => x.trim().toLowerCase()).filter(Boolean);
  const email = session.user.email?.trim().toLowerCase();
  return Boolean(email && allowlist.includes(email));
}

export async function GET() {
  if (!(await requireAdmin())) return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  try {
    const reports = await prisma.report.findMany({
      take: 100,
      orderBy: { createdAt: 'desc' },
      include: {
        reporter: { select: { id: true, fullName: true, email: true } },
        reportedUser: { select: { id: true, fullName: true, email: true, isVerified: true } },
      },
    });
    return NextResponse.json({ reports }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('Admin reports list failed:', error);
    return NextResponse.json({ error: 'Could not load the safety queue.' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  if (!(await requireAdmin())) return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
  try {
    const body: unknown = await request.json();
    if (!body || typeof body !== 'object' || Array.isArray(body)) return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
    const { id, status } = body as Record<string, unknown>;
    if (typeof id !== 'string' || !id || !['pending', 'reviewed', 'resolved', 'dismissed'].includes(String(status))) {
      return NextResponse.json({ error: 'A valid report ID and status are required.' }, { status: 400 });
    }
    const report = await prisma.report.update({ where: { id }, data: { status: String(status) } });
    return NextResponse.json({ report });
  } catch (error) {
    console.error('Admin report update failed:', error);
    return NextResponse.json({ error: 'Could not update this report.' }, { status: 500 });
  }
}
