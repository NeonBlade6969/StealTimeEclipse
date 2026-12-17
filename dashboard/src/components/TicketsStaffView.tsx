'use client';

import { useState } from 'react';
import type { ChannelInfo } from './types';

interface TicketItem {
  id: string;
  user: string;
  category: string;
  status: 'open' | 'claimed' | 'closed';
  claimedBy: string | null;
  createdAt: string;
  transcript: string;
}

const INITIAL_TICKETS: TicketItem[] = [
  {
    id: '#1042',
    user: 'aelqq',
    category: 'Partner Applications',
    status: 'open',
    claimedBy: null,
    createdAt: '12 mins ago',
    transcript: '<h3>Ticket #1042 — Partner Applications</h3><p><b>aelqq:</b> Hi! I have 320 TikTok followers and 1.2k views on my Steal Time: Eclipse video.</p>'
  },
  {
    id: '#1041',
    user: 'axskin',
    category: 'Bug Reports',
    status: 'claimed',
    claimedBy: 'z_justalex_z',
    createdAt: '1 hr ago',
    transcript: '<h3>Ticket #1041 — Bug Reports</h3><p><b>axskin:</b> Sword equip animation glitches when teleporting.</p><p><b>z_justalex_z:</b> Thanks! Logged for the next patch.</p>'
  },
  {
    id: '#1040',
    user: 'justrukii',
    category: 'Support Ticket',
    status: 'closed',
    claimedBy: 'z_justalex_z',
    createdAt: 'Yesterday',
    transcript: '<h3>Ticket #1040 — Support Ticket</h3><p><b>justrukii:</b> Resolved my daily reward claim issue, thank you!</p>'
  }
];

export default function TicketsStaffView({
  channels,
  onToast
}: {
  channels: ChannelInfo[];
  onToast: (type: 'ok' | 'err', msg: string) => void;
}) {
  const textChannels = channels.filter((c) => c.type === 0 || c.type === 5);
  const [subtab, setSubtab] = useState<'tickets' | 'staff' | 'config'>('tickets');
  const [tickets, setTickets] = useState<TicketItem[]>(INITIAL_TICKETS);
  const [transcriptHtml, setTranscriptHtml] = useState<string | null>(null);
  const [notes, setNotes] = useState<Array<{ user: string; note: string }>>([
    { user: 'aelqq', note: 'Verified TikTok creator — fast-track review.' }
  ]);
  const [noteUser, setNoteUser] = useState('');
  const [noteText, setNoteText] = useState('');
  const [autoCloseHours, setAutoCloseHours] = useState(48);
  const [panelChannel, setPanelChannel] = useState(textChannels[0]?.id || '');

  async function postDropdownNow() {
    const ch = panelChannel || textChannels[0]?.id;
    if (!ch) return onToast('err', 'No channel selected');
    const res = await fetch('/api/discord/ticket-dropdown', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        channelId: ch,
        title: 'Steal Time: Eclipse — Tickets',
        description: 'Select a category from the dropdown below to open a ticket.',
        options: [
          { label: 'Support Ticket', description: 'Get help from moderators or administrators.', value: 'support', emoji: '🛠️' },
          { label: 'Bug Reports', description: 'Create a bug report ticket to report bugs.', value: 'bug_report', emoji: '🐛' },
          { label: 'Tester Applications', description: 'Apply for being an in-game tester.', value: 'tester_app', emoji: '🧪' },
          { label: 'Staff Applications', description: 'Apply for being an in-game and Discord Staff.', value: 'staff_app', emoji: '🛡️' },
          { label: 'Partner Applications', description: 'Apply for being an official content creator.', value: 'partner_app', emoji: '🤝' }
        ]
      })
    });
    if (res.ok) onToast('ok', 'Ticket dropdown panel posted to Discord!');
    else onToast('err', 'Failed to post ticket panel');
  }

  return (
    <div className="animate-panel space-y-5">
      <div className="flex flex-wrap gap-2">
        {([
          ['tickets', '🎫 Live Tickets'],
          ['staff', '🛡️ Staff Performance & Notes'],
          ['config', '⚙️ Panel & Auto-Close Config']
        ] as const).map(([id, label]) => (
          <button
            key={id}
            onClick={() => setSubtab(id)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
              subtab === id ? 'bg-[#5865F2] text-white' : 'bg-[#2b2d31] text-zinc-300 hover:bg-[#35373c]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {subtab === 'tickets' && (
        <div className="space-y-3">
          {tickets.map((t) => (
            <div key={t.id} className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#1e1f22] bg-[#2b2d31] p-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-white">{t.id} • {t.category}</span>
                  <span
                    className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                      t.status === 'open'
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : t.status === 'claimed'
                        ? 'bg-amber-500/20 text-amber-300'
                        : 'bg-zinc-700 text-zinc-300'
                    }`}
                  >
                    {t.status}
                  </span>
                </div>
                <p className="mt-1 text-xs text-zinc-400">
                  Opened by @{t.user} • {t.createdAt} {t.claimedBy ? `• Claimed by @${t.claimedBy}` : ''}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setTranscriptHtml(t.transcript)}
                  className="rounded-lg bg-[#313338] px-3 py-1.5 text-xs text-zinc-200 hover:bg-[#3b3d44]"
                >
                  📄 Transcript
                </button>
                {t.status !== 'closed' && (
                  <>
                    <button
                      onClick={() => {
                        setTickets((prev) => prev.map((x) => (x.id === t.id ? { ...x, status: 'claimed', claimedBy: 'You' } : x)));
                        onToast('ok', `Claimed ticket ${t.id}`);
                      }}
                      className="rounded-lg bg-[#5865F2] px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Claim
                    </button>
                    <button
                      onClick={() => {
                        setTickets((prev) => prev.map((x) => (x.id === t.id ? { ...x, status: 'closed' } : x)));
                        onToast('ok', `Closed ticket ${t.id}`);
                      }}
                      className="rounded-lg bg-red-600/80 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-600"
                    >
                      Close
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {subtab === 'staff' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-[#1e1f22] bg-[#2b2d31] p-5">
            <h3 className="text-base font-semibold text-white">Staff Performance</h3>
            <div className="mt-4 space-y-2.5 text-sm">
              {[
                { name: 'z_justalex_z', tickets: 48, mods: 31 },
                { name: 'izej', tickets: 22, mods: 19 },
                { name: 'apekatt911', tickets: 15, mods: 11 }
              ].map((s) => (
                <div key={s.name} className="flex items-center justify-between rounded-lg bg-[#313338] px-4 py-3">
                  <span className="font-medium text-white">@{s.name}</span>
                  <span className="text-xs text-zinc-400">{s.tickets} tickets • {s.mods} mod actions</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-[#1e1f22] bg-[#2b2d31] p-5">
            <h3 className="text-base font-semibold text-white">Internal Staff Notes</h3>
            <div className="mt-3 flex gap-2">
              <input value={noteUser} onChange={(e) => setNoteUser(e.target.value)} placeholder="Username" className="w-1/3 rounded-lg bg-[#1e1f22] px-3 py-1.5 text-xs text-white" />
              <input value={noteText} onChange={(e) => setNoteText(e.target.value)} placeholder="Private note..." className="flex-1 rounded-lg bg-[#1e1f22] px-3 py-1.5 text-xs text-white" />
              <button
                onClick={() => {
                  if (!noteUser || !noteText) return;
                  setNotes([{ user: noteUser, note: noteText }, ...notes]);
                  setNoteUser('');
                  setNoteText('');
                  onToast('ok', 'Added internal staff note');
                }}
                className="rounded-lg bg-[#5865F2] px-3 py-1.5 text-xs font-semibold text-white"
              >
                Add
              </button>
            </div>
            <div className="mt-4 space-y-2">
              {notes.map((n, i) => (
                <div key={i} className="rounded-lg bg-[#313338] p-3 text-xs">
                  <span className="font-semibold text-white">@{n.user}:</span> <span className="text-zinc-300">{n.note}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {subtab === 'config' && (
        <div className="max-w-xl space-y-4 rounded-xl border border-[#1e1f22] bg-[#2b2d31] p-5">
          <h3 className="text-base font-semibold text-white">Ticket Panel &amp; Auto-Close</h3>
          <div>
            <label className="mb-1 block text-xs text-zinc-400">Target Channel</label>
            <select
              value={panelChannel || textChannels[0]?.id || ''}
              onChange={(e) => setPanelChannel(e.target.value)}
              className="w-full rounded-lg bg-[#1e1f22] px-3 py-2 text-sm text-white"
            >
              {textChannels.map((c) => (
                <option key={c.id} value={c.id}>#{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs text-zinc-400">Auto-Close Inactive Tickets (Hours): {autoCloseHours}h</label>
            <input type="range" min={6} max={168} value={autoCloseHours} onChange={(e) => setAutoCloseHours(Number(e.target.value))} className="w-full" />
          </div>
          <button onClick={postDropdownNow} className="w-full rounded-lg bg-[#5865F2] py-2.5 text-sm font-semibold text-white hover:bg-[#4752C4]">
            Post Ticket Dropdown Panel Now
          </button>
        </div>
      )}

      {transcriptHtml && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="animate-panel w-full max-w-lg rounded-xl border border-[#1e1f22] bg-[#2b2d31] p-6">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-semibold text-white">HTML Transcript Viewer</h3>
              <button onClick={() => setTranscriptHtml(null)} className="text-zinc-400 hover:text-white">✕</button>
            </div>
            <div className="rounded-lg bg-[#1e1f22] p-4 text-sm text-zinc-200" dangerouslySetInnerHTML={{ __html: transcriptHtml }} />
          </div>
        </div>
      )}
    </div>
  );
}
