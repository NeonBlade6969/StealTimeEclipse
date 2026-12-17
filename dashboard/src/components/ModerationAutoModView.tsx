'use client';

import { useState } from 'react';

interface ModCase {
  id: number;
  type: 'WARN' | 'MUTE' | 'KICK' | 'BAN';
  user: string;
  mod: string;
  reason: string;
  date: string;
}

const INITIAL_CASES: ModCase[] = [
  { id: 108, type: 'BAN', user: 'raider_99', mod: 'z_justalex_z', reason: 'Mass spam / raid attempt', date: '2026-12-17 14:12' },
  { id: 107, type: 'MUTE', user: 'toxic_kid', mod: 'izej', reason: 'Repeated capslock & disrespect', date: '2026-12-17 11:05' },
  { id: 106, type: 'WARN', user: 'spambot2', mod: 'AutoMod', reason: 'Discord invite link blocked', date: '2026-12-16 22:40' },
  { id: 105, type: 'KICK', user: 'alt_acc1', mod: 'z_justalex_z', reason: 'New account alt check trigger', date: '2026-12-16 19:15' }
];

export default function ModerationAutoModView({
  onToast
}: {
  onToast: (type: 'ok' | 'err', msg: string) => void;
}) {
  const [cases, setCases] = useState<ModCase[]>(INITIAL_CASES);
  const [search, setSearch] = useState('');
  const [lockdown, setLockdown] = useState(false);

  const [spamLimit, setSpamLimit] = useState(5);
  const [mentionCap, setMentionCap] = useState(4);
  const [blockInvites, setBlockInvites] = useState(true);
  const [blockLinks, setBlockLinks] = useState(false);
  const [bannedWords, setBannedWords] = useState('scam, free robux, nitro gift');

  const filtered = cases.filter(
    (c) =>
      c.user.toLowerCase().includes(search.toLowerCase()) ||
      c.reason.toLowerCase().includes(search.toLowerCase()) ||
      String(c.id).includes(search)
  );

  function exportCsv() {
    const csv = ['CaseID,Type,User,Moderator,Reason,Date', ...cases.map((c) => `${c.id},${c.type},${c.user},${c.mod},"${c.reason}",${c.date}`)].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mod-cases.csv';
    a.click();
    URL.revokeObjectURL(url);
    onToast('ok', 'Exported mod-cases.csv');
  }

  return (
    <div className="animate-panel space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-red-900/50 bg-red-950/30 p-4">
        <div>
          <h2 className="text-base font-bold text-white">🚨 Server Raid Protection &amp; Lockdown</h2>
          <p className="text-xs text-zinc-300">Immediately lock public channels and block new joins during a raid.</p>
        </div>
        <button
          onClick={() => {
            setLockdown(!lockdown);
            onToast('ok', !lockdown ? 'Server Lockdown ENABLED' : 'Server Lockdown DISABLED');
          }}
          className={`rounded-lg px-4 py-2 text-sm font-bold text-white transition ${
            lockdown ? 'bg-emerald-600 hover:bg-emerald-500' : 'bg-red-600 hover:bg-red-500'
          }`}
        >
          {lockdown ? '🔓 Disable Lockdown' : '🔒 Activate Lockdown'}
        </button>
      </div>

      <div className="rounded-xl border border-[#1e1f22] bg-[#2b2d31] p-5">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-base font-semibold text-white">Visual AutoMod Rules</h3>
          <button onClick={() => onToast('ok', 'Saved AutoMod rules!')} className="rounded-lg bg-[#5865F2] px-3.5 py-1.5 text-xs font-semibold text-white">
            Save Rules
          </button>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs text-zinc-400">Spam Limit: {spamLimit} msgs / 5s</label>
            <input type="range" min={2} max={15} value={spamLimit} onChange={(e) => setSpamLimit(Number(e.target.value))} className="w-full" />
          </div>
          <div>
            <label className="mb-1 block text-xs text-zinc-400">Mass-Mention Cap: {mentionCap} mentions</label>
            <input type="range" min={2} max={15} value={mentionCap} onChange={(e) => setMentionCap(Number(e.target.value))} className="w-full" />
          </div>
          <label className="flex items-center gap-2 text-sm text-zinc-200">
            <input type="checkbox" checked={blockInvites} onChange={(e) => setBlockInvites(e.target.checked)} />
            Block Discord Invite Links
          </label>
          <label className="flex items-center gap-2 text-sm text-zinc-200">
            <input type="checkbox" checked={blockLinks} onChange={(e) => setBlockLinks(e.target.checked)} />
            Block All External URLs
          </label>
        </div>
        <div className="mt-4">
          <label className="mb-1 block text-xs text-zinc-400">Banned Words / Regex (comma separated)</label>
          <input value={bannedWords} onChange={(e) => setBannedWords(e.target.value)} className="w-full rounded-lg bg-[#1e1f22] px-3 py-2 text-sm text-white" />
        </div>
      </div>

      <div className="rounded-xl border border-[#1e1f22] bg-[#2b2d31] p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-semibold text-white">Moderation Case History</h3>
          <div className="flex gap-2">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search case ID, user, reason..."
              className="rounded-lg bg-[#1e1f22] px-3 py-1.5 text-xs text-white"
            />
            <button onClick={exportCsv} className="rounded-lg bg-[#313338] px-3 py-1.5 text-xs text-zinc-200 hover:bg-[#3b3d44]">
              ⬇️ Export CSV
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#1e1f22] text-zinc-400">
              <tr>
                <th className="py-2">Case</th>
                <th className="py-2">Action</th>
                <th className="py-2">User</th>
                <th className="py-2">Moderator</th>
                <th className="py-2">Reason</th>
                <th className="py-2 text-right">Quick Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1e1f22] text-zinc-200">
              {filtered.map((c) => (
                <tr key={c.id} className="hover:bg-[#313338]">
                  <td className="py-2.5 font-mono">#{c.id}</td>
                  <td className="py-2.5 font-semibold">{c.type}</td>
                  <td className="py-2.5">@{c.user}</td>
                  <td className="py-2.5 text-zinc-400">{c.mod}</td>
                  <td className="py-2.5">{c.reason}</td>
                  <td className="py-2.5 text-right">
                    <button
                      onClick={() => {
                        setCases((prev) => prev.filter((x) => x.id !== c.id));
                        onToast('ok', `Resolved Case #${c.id}`);
                      }}
                      className="text-[#99aab5] hover:text-white"
                    >
                      Pardon / Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
