import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { discordFetch, GuildChannel, GuildEmoji } from '@/lib/discord';

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const guildId = process.env.DISCORD_GUILD_ID;
  if (!guildId) {
    return NextResponse.json({ error: 'DISCORD_GUILD_ID not configured' }, { status: 500 });
  }

  try {
    const [channels, emojis] = await Promise.all([
      discordFetch<GuildChannel[]>(`/guilds/${guildId}/channels`),
      discordFetch<GuildEmoji[]>(`/guilds/${guildId}/emojis`)
    ]);

    const textChannels = channels
      .filter((c) => c.type === 0 || c.type === 2 || c.type === 4 || c.type === 5 || c.type === 13)
      .sort((a, b) => a.position - b.position);

    return NextResponse.json({ channels: textChannels, emojis });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to fetch guild data';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
