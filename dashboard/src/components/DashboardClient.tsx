'use client';

import { useEffect, useState } from 'react';
import type { SessionUser } from '@/lib/auth';

interface Channel {
  id: string;
  name: string;
}

interface Emoji {
  id: string;
  name: string;
  animated?: boolean;
}

interface TicketOption {
  label: string;
  description: string;
  value: string;
  emoji: string;
}

const DEFAULT_TICKET_OPTIONS: TicketOption[] = [
  { label: 'Support Ticket', description: 'Get help from moderators or administrators.', value: 'support', emoji: '🛠️' },
  { label: 'Bug Reports', description: 'Create a bug report ticket to report bugs.', value: 'bug_report', emoji: '🐛' },
  { label: 'Tester Applications', description: 'Apply for being an in-game tester.', value: 'tester_app', emoji: '🧪' },
  { label: 'Staff Applications', description: 'Apply for being an in-game and Discord Staff.', value: 'staff_app', emoji: '🛡️' },
  { label: 'Partner Applications', description: 'Apply for being an official content creator for this game.', value: 'partner_app', emoji: '🤝' }
];

export default function DashboardClient({ user }: { user: SessionUser }) {
  const [tab, setTab] = useState<'embed' | 'tickets'>('embed');
  const [channels, setChannels] = useState<Channel[]>([]);
  const [emojis, setEmojis] = useState<Emoji[]>([]);
  const [channelId, setChannelId] = useState('');
  const [status, setStatus] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);
  const [sending, setSending] = useState(false);

  // Embed state
  const [title, setTitle] = useState(':Partner: Steal Time: Eclipse — Partner Requirements');
  const [description, setDescription] = useState(
    'Want to become an official content creator for **Steal Time: Eclipse**? Meet the requirements for at least one platform below to apply!'
  );
  const [color, setColor] = useState('#7B2CBF');
  const [footer, setFooter] = useState('Steal Time: Eclipse');

  // Ticket dropdown state
  const [ticketTitle, setTicketTitle] = useState('Steal Time: Eclipse — Tickets');
  const [ticketDesc, setTicketDesc] = useState('Select a category from the dropdown below to open a ticket.');
  const [options, setOptions] = useState<TicketOption[]>(DEFAULT_TICKET_OPTIONS);

  useEffect(() => {
    fetch('/api/discord/guild')
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.channels)) {
          setChannels(data.channels);
          if (data.channels.length > 0) setChannelId(data.channels[0].id);
        }
        if (Array.isArray(data.emojis)) {
          setEmojis(data.emojis);
        }
      })
      .catch(() => {});
  }, []);

  async function handleSendEmbed(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    setStatus(null);
    try {
      const res = await fetch('/api/discord/embed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ channelId, title, description, color, footer })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to send embed');
      setStatus({ type: 'ok', msg: 'Embed sent to Discord!' });
    } catch (err) {
      setStatus({ type: 'err', msg: err instanceof Error ? err.message : 'Error sending embed' });
    } finally {
      setSending(false);
    }
  }

  async function handleSendTicketDropdown(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    setStatus(null);
    try {
      const res = await fetch('/api/discord/ticket-dropdown', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          channelId,
          title: ticketTitle,
          description: ticketDesc,
          options
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to post ticket dropdown');
      setStatus({ type: 'ok', msg: 'Ticket dropdown posted to Discord!' });
    } catch (err) {
      setStatus({ type: 'err', msg: err instanceof Error ? err.message : 'Error posting dropdown' });
    } finally {
      setSending(false);
    }
  }

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.reload();
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Steal Time: Eclipse Dashboard</h1>
          <p className="text-sm text-zinc-400">Logged in as {user.username}</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              setTab('embed');
              setStatus(null);
            }}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
              tab === 'embed' ? 'bg-purple-600 text-white' : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
            }`}
          >
            Embed Builder
          </button>
          <button
            onClick={() => {
              setTab('tickets');
              setStatus(null);
            }}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
              tab === 'tickets' ? 'bg-purple-600 text-white' : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
            }`}
          >
            Ticket Dropdowns
          </button>
          <button
            onClick={handleLogout}
            className="rounded-lg bg-zinc-800 px-3 py-2 text-sm text-zinc-300 hover:bg-zinc-700"
          >
            Logout
          </button>
        </div>
      </header>

      {status && (
        <div
          className={`mb-6 rounded-lg border px-4 py-3 text-sm ${
            status.type === 'ok'
              ? 'border-emerald-700 bg-emerald-950/60 text-emerald-300'
              : 'border-red-700 bg-red-950/60 text-red-300'
          }`}
        >
          {status.msg}
        </div>
      )}

      {tab === 'embed' ? (
        <div className="grid gap-6 md:grid-cols-2">
          <form onSubmit={handleSendEmbed} className="space-y-4 rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-400">Target Channel</label>
              <select
                value={channelId}
                onChange={(e) => setChannelId(e.target.value)}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white"
              >
                {channels.map((ch) => (
                  <option key={ch.id} value={ch.id}>
                    #{ch.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-400">Title</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white"
                required
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-400">Description</label>
              <textarea
                rows={7}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white"
                required
              />
              {emojis.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {emojis.slice(0, 12).map((em) => (
                    <button
                      type="button"
                      key={em.id}
                      onClick={() => setDescription((d) => `${d} :${em.name}:`)}
                      className="rounded bg-zinc-800 px-2 py-0.5 text-xs text-zinc-300 hover:bg-zinc-700"
                    >
                      :{em.name}:
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-400">Color</label>
                <input
                  type="color"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  className="h-10 w-full cursor-pointer rounded-lg border border-zinc-700 bg-zinc-950 p-1"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-400">Footer</label>
                <input
                  value={footer}
                  onChange={(e) => setFooter(e.target.value)}
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={sending || !channelId}
              className="w-full rounded-lg bg-purple-600 py-2.5 text-sm font-semibold text-white hover:bg-purple-500 disabled:opacity-50"
            >
              {sending ? 'Sending...' : 'Send Embed as Bot'}
            </button>
          </form>

          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
            <p className="mb-3 text-xs font-medium uppercase tracking-wider text-zinc-400">Live Preview</p>
            <div
              className="rounded-lg bg-[#2b2d31] p-4"
              style={{ borderLeft: `4px solid ${color}` }}
            >
              <div className="mb-2 font-semibold text-white">{title || 'Embed Title'}</div>
              <div className="whitespace-pre-wrap text-sm text-zinc-300">{description || 'Embed description...'}</div>
              {footer && <div className="mt-3 text-xs text-zinc-400">{footer}</div>}
            </div>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSendTicketDropdown} className="space-y-5 rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-400">Target Channel</label>
              <select
                value={channelId}
                onChange={(e) => setChannelId(e.target.value)}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white"
              >
                {channels.map((ch) => (
                  <option key={ch.id} value={ch.id}>
                    #{ch.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-400">Panel Title</label>
              <input
                value={ticketTitle}
                onChange={(e) => setTicketTitle(e.target.value)}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-400">Panel Description</label>
            <input
              value={ticketDesc}
              onChange={(e) => setTicketDesc(e.target.value)}
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white"
            />
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="text-xs font-medium text-zinc-400">Dropdown Options ({options.length}/25)</label>
              <button
                type="button"
                onClick={() =>
                  setOptions((prev) => [
                    ...prev,
                    { label: 'New Category', description: 'Category description', value: `cat_${Date.now()}`, emoji: '🎫' }
                  ])
                }
                disabled={options.length >= 25}
                className="rounded bg-zinc-800 px-3 py-1 text-xs text-zinc-200 hover:bg-zinc-700 disabled:opacity-50"
              >
                + Add Option
              </button>
            </div>

            <div className="space-y-3">
              {options.map((opt, idx) => (
                <div key={idx} className="grid gap-2 rounded-lg border border-zinc-800 bg-zinc-950 p-3 md:grid-cols-12">
                  <input
                    value={opt.emoji}
                    onChange={(e) => {
                      const next = [...options];
                      next[idx].emoji = e.target.value;
                      setOptions(next);
                    }}
                    placeholder="🎫"
                    className="rounded border border-zinc-700 bg-zinc-900 px-2 py-1.5 text-center text-sm md:col-span-1"
                  />
                  <input
                    value={opt.label}
                    onChange={(e) => {
                      const next = [...options];
                      next[idx].label = e.target.value;
                      setOptions(next);
                    }}
                    placeholder="Header"
                    className="rounded border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-sm md:col-span-3"
                  />
                  <input
                    value={opt.description}
                    onChange={(e) => {
                      const next = [...options];
                      next[idx].description = e.target.value;
                      setOptions(next);
                    }}
                    placeholder="Description"
                    className="rounded border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-sm md:col-span-5"
                  />
                  <input
                    value={opt.value}
                    onChange={(e) => {
                      const next = [...options];
                      next[idx].value = e.target.value;
                      setOptions(next);
                    }}
                    placeholder="id"
                    className="rounded border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-sm md:col-span-2"
                  />
                  <button
                    type="button"
                    onClick={() => setOptions((prev) => prev.filter((_, i) => i !== idx))}
                    className="rounded bg-red-950/60 px-2 py-1.5 text-xs text-red-300 hover:bg-red-900/60 md:col-span-1"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={sending || !channelId || options.length === 0}
            className="w-full rounded-lg bg-purple-600 py-2.5 text-sm font-semibold text-white hover:bg-purple-500 disabled:opacity-50"
          >
            {sending ? 'Posting...' : 'Post Ticket Dropdown'}
          </button>
        </form>
      )}
    </div>
  );
}
