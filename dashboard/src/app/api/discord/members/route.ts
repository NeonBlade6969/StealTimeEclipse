import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { discordFetch } from '@/lib/discord';

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const guildId = req.nextUrl.searchParams.get('guildId') || process.env.DISCORD_GUILD_ID;
  if (!guildId) return NextResponse.json({ error: 'guildId required' }, { status: 400 });

  try {
    const [members, roles] = await Promise.all([
      discordFetch<unknown[]>(`/guilds/${guildId}/members?limit=50`).catch(() => []),
      discordFetch<unknown[]>(`/guilds/${guildId}/roles`).catch(() => [])
    ]);
    return NextResponse.json({ members, roles });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Failed to fetch members' }, { status: 500 });
  }
}
