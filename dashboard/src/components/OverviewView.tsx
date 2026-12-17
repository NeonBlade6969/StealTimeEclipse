'use client';

import type { GuildInfo, SlashCommandInfo } from './types';

export default function OverviewView({
  guilds,
  selectedGuild,
  commands,
  ping,
  onNavigate
}: {
  guilds: GuildInfo[];
  selectedGuild: GuildInfo | null;
  commands: SlashCommandInfo[];
  ping: number;
  onNavigate: (tab: 'mini-discord' | 'embed-builder' | 'custom-commands' | 'eclipser') => void;
}) {
  const totalMembers = guilds.reduce((acc, g) => acc + (g.approximate_member_count || 0), 0);
  const weeklyActivity = [34, 52, 41, 68, 84, 61, 93];
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const topCommands = [
    { name: '!help', count: 142 },
    { name: '!dailyreward', count: 118 },
    { name: '!embed', count: 74 },
    { name: '!ticketdropdown', count: 51 },
    { name: '!ban', count: 19 }
  ];

  return (
    <div className="animate-panel space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#1e1f22] bg-[#2b2d31] px-5 py-3 text-xs">
        <div className="flex flex-wrap items-center gap-5">
          <span className="flex items-center gap-1.5 font-semibold text-emerald-400">● Gateway Connected</span>
          <span className="text-zinc-300">Ping: <b>{ping} ms</b></span>
          <span className="text-zinc-300">Uptime: <b>99.94%</b></span>
          <span className="text-zinc-300">Shard: <b>#0 (1/1)</b></span>
        </div>
        <div className="flex items-center gap-4 text-zinc-400">
          <span>CPU: 4.2%</span>
          <span>RAM: 148 MB / 512 MB</span>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[#1e1f22] bg-[#2b2d31] p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-zinc-400">Total Servers</p>
          <p className="mt-2 text-3xl font-bold text-white">{guilds.length}</p>
          <p className="mt-1 text-xs text-emerald-400">Connected via Discord API</p>
        </div>
        <div className="rounded-xl border border-[#1e1f22] bg-[#2b2d31] p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-zinc-400">Total Users</p>
          <p className="mt-2 text-3xl font-bold text-white">{totalMembers.toLocaleString()}</p>
          <p className="mt-1 text-xs text-zinc-400">
            {selectedGuild ? `${selectedGuild.name}: ${selectedGuild.approximate_member_count || 0}` : 'All guilds'}
          </p>
        </div>
        <div className="rounded-xl border border-[#1e1f22] bg-[#2b2d31] p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-zinc-400">Total Bot Commands</p>
          <p className="mt-2 text-3xl font-bold text-white">87</p>
          <p className="mt-1 text-xs text-[#949ba4]">{commands.length} synced slash • 10 categories</p>
        </div>
        <div className="rounded-xl border border-[#1e1f22] bg-[#2b2d31] p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-zinc-400">Peak Voice Hour</p>
          <p className="mt-2 text-3xl font-bold text-white">8:00 PM</p>
          <p className="mt-1 text-xs text-purple-400">Avg 18 concurrent users</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-[#1e1f22] bg-[#2b2d31] p-5">
          <h2 className="text-base font-semibold text-white">Member &amp; Message Activity</h2>
          <p className="text-xs text-zinc-400">7-day server activity trend</p>
          <div className="flex h-44 items-end gap-3 pt-4">
            {weeklyActivity.map((val, idx) => (
              <div key={days[idx]} className="flex flex-1 flex-col items-center gap-2">
                <div className="w-full rounded-t-md bg-[#5865F2]/80 transition-all hover:bg-[#5865F2]" style={{ height: `${val}%` }} />
                <span className="text-xs text-zinc-400">{days[idx]}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-[#1e1f22] bg-[#2b2d31] p-5">
          <h2 className="text-base font-semibold text-white">Most-Used Commands</h2>
          <p className="text-xs text-zinc-400">Top commands from your 87 commands</p>
          <div className="mt-4 space-y-3">
            {topCommands.map((c) => (
              <div key={c.name} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-white">{c.name}</span>
                  <span className="text-zinc-400">{c.count} runs</span>
                </div>
                <div className="h-2 w-full rounded-full bg-[#1e1f22]">
                  <div className="h-2 rounded-full bg-purple-500" style={{ width: `${Math.min(100, (c.count / 150) * 100)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-[#1e1f22] bg-[#2b2d31] p-5">
          <h2 className="text-base font-semibold text-white">Quick Actions</h2>
          <p className="mt-1 text-xs text-zinc-400">Press Ctrl+K anywhere for Command Palette</p>
          <div className="mt-4 space-y-2.5">
            <button
              onClick={() => onNavigate('eclipser')}
              className="flex w-full items-center justify-between rounded-lg bg-gradient-to-r from-[#5865F2]/20 to-purple-600/20 px-4 py-3 text-left text-sm font-medium text-white ring-1 ring-[#5865F2]/40 hover:from-[#5865F2]/30 hover:to-purple-600/30"
            >
              <span>🤖 Ask Eclipser AI</span>
              <span className="text-xs text-zinc-300">→</span>
            </button>
            <button
              onClick={() => onNavigate('mini-discord')}
              className="flex w-full items-center justify-between rounded-lg bg-[#313338] px-4 py-3 text-left text-sm font-medium text-white hover:bg-[#3b3d44]"
            >
              <span>💬 Open Mini Discord</span>
              <span className="text-xs text-zinc-400">→</span>
            </button>
            <button
              onClick={() => onNavigate('embed-builder')}
              className="flex w-full items-center justify-between rounded-lg bg-[#313338] px-4 py-3 text-left text-sm font-medium text-white hover:bg-[#3b3d44]"
            >
              <span>✨ Visual Embed &amp; Welcome</span>
              <span className="text-xs text-zinc-400">→</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
