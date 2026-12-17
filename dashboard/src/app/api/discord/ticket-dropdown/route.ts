import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { discordFetch } from '@/lib/discord';

interface DropdownOption {
  label: string;
  description: string;
  value: string;
  emoji?: string;
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = (await req.json()) as {
    channelId?: string;
    title?: string;
    description?: string;
    placeholder?: string;
    options?: DropdownOption[];
  };

  if (!body.channelId || !body.options || body.options.length === 0) {
    return NextResponse.json({ error: 'channelId and at least one option are required' }, { status: 400 });
  }

  const payload = {
    embeds: [
      {
        title: body.title || 'Steal Time: Eclipse — Tickets',
        description: body.description || 'Select a category from the dropdown below to open a ticket.',
        color: 0x7b2cbf,
        footer: { text: 'Steal Time: Eclipse • Ticket System' },
        timestamp: new Date().toISOString()
      }
    ],
    components: [
      {
        type: 1,
        components: [
          {
            type: 3,
            custom_id: 'ticket_select',
            placeholder: body.placeholder || 'Select a ticket category...',
            options: body.options.slice(0, 25).map((opt) => ({
              label: opt.label.slice(0, 100),
              description: opt.description.slice(0, 100),
              value: opt.value.slice(0, 100),
              ...(opt.emoji ? { emoji: { name: opt.emoji } } : {})
            }))
          }
        ]
      }
    ]
  };

  try {
    const result = await discordFetch(`/channels/${body.channelId}/messages`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    return NextResponse.json({ ok: true, result });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to post ticket dropdown';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
