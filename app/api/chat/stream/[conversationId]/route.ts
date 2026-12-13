import { getServerSession } from 'next-auth';
import { NextRequest, NextResponse } from 'next/server';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 25;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function GET(request: NextRequest, context: { params: { conversationId: string } }) {
  const session = await getServerSession(authOptions);
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });

  const conversationId = context.params.conversationId;
  const conversation = await prisma.conversation.findUnique({ where: { id: conversationId }, include: { match: true } });
  if (!conversation || (conversation.match.user1Id !== userId && conversation.match.user2Id !== userId)) {
    return NextResponse.json({ error: 'Conversation not found.' }, { status: 404 });
  }
  const otherId = conversation.match.user1Id === userId ? conversation.match.user2Id : conversation.match.user1Id;
  const blocked = await prisma.block.findFirst({
    where: { OR: [{ blockerId: userId, blockedId: otherId }, { blockerId: otherId, blockedId: userId }] },
  });
  if (blocked) return NextResponse.json({ error: 'Conversation unavailable.' }, { status: 403 });

  const rawAfter = request.nextUrl.searchParams.get('after');
  const parsed = rawAfter ? new Date(rawAfter) : new Date(Date.now() - 60_000);
  let cursor = Number.isNaN(parsed.getTime()) ? new Date(Date.now() - 60_000) : parsed;
  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let closed = false;
      const started = Date.now();
      const seen = new Set<string>();
      const close = () => {
        if (closed) return;
        closed = true;
        try { controller.close(); } catch { /* already closed */ }
      };
      const send = (event: string, value: unknown) => {
        if (!closed) controller.enqueue(encoder.encode('event: ' + event + '\ndata: ' + JSON.stringify(value) + '\n\n'));
      };
      request.signal.addEventListener('abort', close, { once: true });
      send('ready', { connected: true });
      try {
        while (!closed && Date.now() - started < 19_000) {
          const rows = await prisma.message.findMany({
            where: { conversationId, senderId: { not: userId }, createdAt: { gte: cursor } },
            orderBy: { createdAt: 'asc' }, take: 40,
          });
          for (const message of rows) {
            if (seen.has(message.id)) continue;
            seen.add(message.id);
            if (message.createdAt > cursor) cursor = message.createdAt;
            send('message', {
              id: message.id, conversation_id: message.conversationId, sender_id: message.senderId,
              content: message.content, created_at: message.createdAt.toISOString(), read_at: message.readAt?.toISOString() ?? null,
            });
          }
          if (!closed) controller.enqueue(encoder.encode(': keep-alive\n\n'));
          await wait(1400);
        }
      } catch (error) {
        console.warn('Chat event stream ended:', error instanceof Error ? error.message : 'unknown');
      } finally {
        request.signal.removeEventListener('abort', close);
        close();
      }
    },
    cancel() { /* request cancellation is handled by the abort listener */ },
  });

  return new Response(stream, {
    headers: { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' },
  });
}
