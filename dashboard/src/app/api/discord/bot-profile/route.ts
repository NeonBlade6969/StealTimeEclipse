import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { discordFetch } from '@/lib/discord';

export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = (await req.json()) as { guildId?: string; nick: string };
  const guildId = body.guildId || process.env.DISCORD_GUILD_ID;
  if (!guildId) return NextResponse.json({ error: 'guildId required' }, { status: 400 });

  try {
    await discordFetch(`/guilds/${guildId}/members/@me`, {
      method: 'PATCH',
      body: JSON.stringify({ nick: body.nick })
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Failed to update nickname' }, { status: 500 });
  }
}
