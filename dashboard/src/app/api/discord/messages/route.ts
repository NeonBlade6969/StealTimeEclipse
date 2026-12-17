import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { discordFetch } from '@/lib/discord';

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const channelId = req.nextUrl.searchParams.get('channelId');
  if (!channelId) return NextResponse.json({ error: 'channelId required' }, { status: 400 });

  try {
    const messages = await discordFetch<unknown[]>(`/channels/${channelId}/messages?limit=40`);
    return NextResponse.json({ messages: messages.reverse() });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Failed to load messages' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = (await req.json()) as {
    channelId: string;
    content?: string;
    embeds?: unknown[];
    components?: unknown[];
    replyToMessageId?: string;
    typing?: boolean;
  };

  if (!body.channelId) return NextResponse.json({ error: 'channelId required' }, { status: 400 });

  try {
    if (body.typing) {
      await discordFetch(`/channels/${body.channelId}/typing`, { method: 'POST' });
      return NextResponse.json({ ok: true });
    }

    const payload: Record<string, unknown> = {};
    if (body.content) payload.content = body.content;
    if (body.embeds?.length) payload.embeds = body.embeds;
    if (body.components?.length) payload.components = body.components;
    if (body.replyToMessageId) {
      payload.message_reference = { message_id: body.replyToMessageId };
    }

    const message = await discordFetch(`/channels/${body.channelId}/messages`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    return NextResponse.json({ ok: true, message });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Failed to send message' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = (await req.json()) as { channelId: string; messageId: string; content: string };
  try {
    const message = await discordFetch(`/channels/${body.channelId}/messages/${body.messageId}`, {
      method: 'PATCH',
      body: JSON.stringify({ content: body.content })
    });
    return NextResponse.json({ ok: true, message });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Failed to edit message' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const channelId = req.nextUrl.searchParams.get('channelId');
  const messageId = req.nextUrl.searchParams.get('messageId');
  if (!channelId || !messageId) return NextResponse.json({ error: 'channelId and messageId required' }, { status: 400 });

  try {
    await discordFetch(`/channels/${channelId}/messages/${messageId}`, { method: 'DELETE' });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Failed to delete message' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = (await req.json()) as { channelId: string; messageId: string; emoji: string };
  try {
    const encoded = encodeURIComponent(body.emoji);
    await discordFetch(`/channels/${body.channelId}/messages/${body.messageId}/reactions/${encoded}/@me`, {
      method: 'PUT'
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Failed to react' }, { status: 500 });
  }
}
