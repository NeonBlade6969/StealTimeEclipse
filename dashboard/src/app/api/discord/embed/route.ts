import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { discordFetch, GuildEmoji, resolveEmojis } from '@/lib/discord';

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = (await req.json()) as {
    channelId?: string;
    title?: string;
    description?: string;
    color?: string;
    footer?: string;
  };

  if (!body.channelId || !body.title || !body.description) {
    return NextResponse.json({ error: 'channelId, title, and description are required' }, { status: 400 });
  }

  const guildId = process.env.DISCORD_GUILD_ID;
  let emojis: GuildEmoji[] = [];
  if (guildId) {
    emojis = await discordFetch<GuildEmoji[]>(`/guilds/${guildId}/emojis`).catch(() => []);
  }

  const cleanHex = (body.color || '#7B2CBF').replace(/^#/, '');
  const colorInt = /^[0-9a-fA-F]{6}$/.test(cleanHex) ? parseInt(cleanHex, 16) : 0x7b2cbf;

  const embed: Record<string, unknown> = {
    title: resolveEmojis(body.title, emojis),
    description: resolveEmojis(body.description, emojis),
    color: colorInt,
    timestamp: new Date().toISOString(),
    footer: { text: body.footer || 'Steal Time: Eclipse' }
  };

  try {
    const result = await discordFetch(`/channels/${body.channelId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ embeds: [embed] })
    });
    return NextResponse.json({ ok: true, result });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to send embed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
