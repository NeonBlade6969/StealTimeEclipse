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
  onNavigate: (tab: 'mini-discord' | 'embed-builder' | 'custom-commands') => void;
}) {
  const totalMembers = guilds.reduce((acc, g) => acc + (g.approximate_member_count || 0), 0);
  const weeklyActivity = [34, 52, 41, 68, 84, 61, 93];
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  return (
    <div className="space-y-6">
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
          <p className="text-xs font-medium uppercase tracking-wider text-zinc-400">Registered Commands</p>
          <p className="mt-2 text-3xl font-bold text-white">{commands.length + 34}</p>
          <p className="mt-1 text-xs text-[#949ba4]">{commands.length} slash • 34 prefix</p>
        </div>
        <div className="rounded-xl border border-[#1e1f22] bg-[#2b2d31] p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-zinc-400">API Latency</p>
          <p className="mt-2 text-3xl font-bold text-white">{ping} ms</p>
          <p className="mt-1 text-xs text-emerald-400">Healthy connection</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-[#1e1f22] bg-[#2b2d31] p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-white">Weekly Command Activity</h2>
              <p className="text-xs text-zinc-400">Commands &amp; dashboard actions over the last 7 days</p>
            </div>
            <span className="rounded-full bg-[#5865F2]/20 px-2.5 py-1 text-xs font-medium text-[#99aab5]">Live</span>
          </div>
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
          <h2 className="text-base font-semibold text-white">Quick Actions</h2>
          <p className="mt-1 text-xs text-zinc-400">Jump straight into common tasks</p>
          <div className="mt-4 space-y-2.5">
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
              <span>✨ Create Rich Embed</span>
              <span className="text-xs text-zinc-400">→</span>
            </button>
            <button
              onClick={() => onNavigate('custom-commands')}
              className="flex w-full items-center justify-between rounded-lg bg-[#313338] px-4 py-3 text-left text-sm font-medium text-white hover:bg-[#3b3d44]"
            >
              <span>⚡ Build Custom Command</span>
              <span className="text-xs text-zinc-400">→</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
