import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { discordFetch } from '@/lib/discord';

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = (await req.json()) as {
    name: string;
    description: string;
    options?: Array<{ name: string; description: string; type: number; required?: boolean }>;
  };

  try {
    const bot = await discordFetch<{ id: string }>('/users/@me');
    const created = await discordFetch(`/applications/${bot.id}/commands`, {
      method: 'POST',
      body: JSON.stringify({
        name: body.name.toLowerCase().replace(/[^a-z0-9_-]/g, ''),
        description: body.description || 'Custom command',
        options: body.options || []
      })
    });
    return NextResponse.json({ ok: true, command: created });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Failed to publish command' }, { status: 500 });
  }
}
