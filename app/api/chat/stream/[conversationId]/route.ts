import { getServerSession } from 'next-auth';
import { NextRequest, NextResponse } from 'next/server';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 25;
const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
export async function GET(request: NextRequest, context: { params: { conversationId: string } }) {
 const session = await getServerSession(authOptions); const userId = session?.user?.id;
 if (!userId) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
 const conversationId = context.params.conversationId;
 const conversation = await prisma.conversation.findUnique({ where: { id: conversationId }, include: { match: true } });
 if (!conversation || (conversation.match.user1Id !== userId && conversation.match.user2Id !== userId)) return NextResponse.json({ error: 'Conversation not found.' }, { status: 404 });
 const otherId = conversation.match.user1Id === userId ? conversation.match.user2Id : conversation.match.user1Id;
 const blocked = await prisma.block.findFirst({ where: { OR: [{ blockerId: userId, blockedId: otherId }, { blockerId: otherId, blockedId: userId }] } });
 if (blocked) return NextResponse.json({ error: 'Conversation unavailable.' }, { status: 403 });
 const rawAfter = request.nextUrl.searchParams.get('after'); const parsed = rawAfter ? new Date(rawAfter) : new Date(Date.nowֻǱ˞