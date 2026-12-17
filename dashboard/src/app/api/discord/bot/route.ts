import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { discordFetch } from '@/lib/discord';

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const guildId = req.nextUrl.searchParams.get('guildId') || process.env.DISCORD_GUILD_ID || '';
  const start = Date.now();

  try {
    const [botUser, guilds] = await Promise.all([
      discordFetch<{ id: string; username: string; avatar: string | null }>('/users/@me'),
      discordFetch<Array<{ id: string; name: string; icon: string | null; approximate_member_count?: number }>>('/users/@me/guilds?with_counts=true')
    ]);
    const ping = Date.now() - start;

    let commands: unknown[] = [];
    if (botUser.id) {
      commands = await discordFetch<unknown[]>(`/applications/${botUser.id}/commands`).catch(() => []);
    }

    let guildDetails: Record<string, unknown> | null = null;
    if (guildId) {
      guildDetails = await discordFetch<Record<string, unknown>>(`/guilds/${guildId}?with_counts=true`).catch(() => null);
    }

    return NextResponse.json({
      bot: botUser,
      guilds,
      guildDetails,
      commands,
      ping,
      status: 'online'
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to fetch bot info', status: 'offline' },
      { status: 500 }
    );
  }
}
