import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { discordFetch } from '@/lib/discord';

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const guildId = req.nextUrl.searchParams.get('guildId') || process.env.DISCORD_GUILD_ID;
  if (!guildId) return NextResponse.json({ error: 'guildId required' }, { status: 400 });

  try {
    const data = await discordFetch<{ audit_log_entries?: unknown[]; users?: unknown[] }>(
      `/guilds/${guildId}/audit-logs?limit=25`
    );
    return NextResponse.json({ entries: data.audit_log_entries || [], users: data.users || [] });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Failed to fetch audit logs' }, { status: 500 });
  }
}
