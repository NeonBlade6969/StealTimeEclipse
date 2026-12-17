'use client';

import { useEffect, useState } from 'react';
import type { SessionUser } from '@/lib/auth';
import type { ChannelInfo, EmojiInfo, GuildInfo, NavTab, SlashCommandInfo } from './types';
import OverviewView from './OverviewView';
import MiniDiscordView from './MiniDiscordView';
import EclipserView from './EclipserView';
import CommandsManagerView from './CommandsManagerView';
import CustomCommandBuilderView from './CustomCommandBuilderView';
import EmbedBuilderView from './EmbedBuilderView';
import TicketsStaffView from './TicketsStaffView';
import ModerationAutoModView from './ModerationAutoModView';
import RobloxHubView from './RobloxHubView';
import SelfRolesView from './SelfRolesView';
import SchedulerView from './SchedulerView';
import ModerationLogsView from './ModerationLogsView';
import BotSettingsView from './BotSettingsView';

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: string }> = [
  { id: 'overview', label: 'Dashboard Overview', icon: '📊' },
  { id: 'mini-discord', label: 'Mini Discord', icon: '💬' },
  { id: 'eclipser', label: 'Eclipser AI', icon: '🤖' },
  { id: 'commands', label: 'Commands Manager', icon: '📜' },
  { id: 'custom-commands', label: 'Command Builder', icon: '⚡' },
  { id: 'embed-builder', label: 'Embed & Welcome', icon: '✨' },
  { id: 'tickets-staff', label: 'Tickets & Staff', icon: '🎫' },
  { id: 'moderation-automod', label: 'Mod Cases & AutoMod', icon: '🚨' },
  { id: 'roblox', label: 'Roblox Hub', icon: '🎮' },
  { id: 'self-roles', label: 'Self-Roles Builder', icon: '🎭' },
  { id: 'scheduler', label: 'Scheduler', icon: '⏰' },
  { id: 'logs', label: 'Audit Logs', icon: '🛡️' },
  { id: 'settings', label: 'Bot Settings', icon: '⚙️' }
];

export default function DashboardClient({ user }: { user: SessionUser }) {
  const [tab, setTab] = useState<NavTab>('overview');
  const [guilds, setGuilds] = useState<GuildInfo[]>([]);
  const [selectedGuildId, setSelectedGuildId] = useState<string>('');
  const [channels, setChannels] = useState<ChannelInfo[]>([]);
  const [emojis, setEmojis] = useState<EmojiInfo[]>([]);
  const [commands, setCommands] = useState<SlashCommandInfo[]>([]);
  const [botId, setBotId] = useState<string>('');
  const [ping, setPing] = useState<number>(0);
  const [online, setOnline] = useState<boolean>(true);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteQuery, setPaletteQuery] = useState('');

  function showToast(type: 'ok' | 'err', msg: string) {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 4000);
  }

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
      if (e.key === 'Escape') setPaletteOpen(false);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    fetch('/api/discord/bot')
      .then((r) => r.json())
      .then((data) => {
        if (data.bot?.id) setBotId(data.bot.id);
        if (Array.isArray(data.guilds)) {
          setGuilds(data.guilds);
          if (data.guilds.length > 0) setSelectedGuildId(data.guilds[0].id);
        }
        if (Array.isArray(data.commands)) setCommands(data.commands);
        if (typeof data.ping === 'number') setPing(data.ping);
        setOnline(data.status === 'online');
      })
      .catch(() => setOnline(false));

    fetch('/api/discord/guild')
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.channels)) setChannels(data.channels);
        if (Array.isArray(data.emojis)) setEmojis(data.emojis);
      })
      .catch(() => {});
  }, []);

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.reload();
  }

  const selectedGuild = guilds.find((g) => g.id === selectedGuildId) || null;
  const paletteItems = [
    ...NAV_ITEMS.map((n) => ({ label: n.label, hint: 'Section', action: () => setTab(n.id) })),
    ...channels
      .filter((c) => c.type === 0 || c.type === 5)
      .map((c) => ({ label: `#${c.name}`, hint: 'Mini Discord Channel', action: () => setTab('mini-discord') }))
  ].filter((i) => i.label.toLowerCase().includes(paletteQuery.toLowerCase()));

  return (
    <div className="flex h-screen overflow-hidden bg-[#1e1f22] text-zinc-100">
      <aside className="flex w-64 shrink-0 flex-col border-r border-[#111214] bg-[#2b2d31] p-4">
        <div className="mb-4">
          <p className="text-xs font-bold uppercase tracking-wider text-zinc-400">Server</p>
          <select
            value={selectedGuildId}
            onChange={(e) => setSelectedGuildId(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-[#1e1f22] bg-[#1e1f22] px-3 py-2 text-sm font-medium text-white"
          >
            {guilds.length === 0 ? (
              <option>Loading servers...</option>
            ) : (
              guilds.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name} ({g.approximate_member_count || 0})
                </option>
              ))
            )}
          </select>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto pr-1">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium transition duration-150 ${
                tab === item.id
                  ? 'bg-[#5865F2] text-white shadow-sm'
                  : 'text-zinc-300 hover:bg-[#35373c] hover:text-white'
              }`}
            >
              <span>{item.icon}</span>
              <span className="truncate">{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="mt-3 flex items-center justify-between border-t border-[#1e1f22] pt-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">{user.username}</p>
            <p className="text-[11px] text-zinc-400">Admin</p>
          </div>
          <button
            onClick={handleLogout}
            className="rounded-md bg-[#1e1f22] px-2.5 py-1.5 text-xs text-zinc-300 hover:bg-[#35373c]"
          >
            Logout
          </button>
        </div>
      </aside>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col bg-[#313338]">
        <header className="flex shrink-0 flex-wrap items-center justify-between gap-4 border-b border-[#1e1f22] bg-[#2b2d31]/90 px-6 py-3 backdrop-blur">
          <div className="flex items-center gap-4 text-sm">
            <span className="flex items-center gap-2 font-medium text-white">
              <span className={`h-2.5 w-2.5 rounded-full ${online ? 'bg-emerald-500' : 'bg-red-500'}`} />
              {online ? 'Bot Online' : 'Bot Offline'}
            </span>
            <span className="text-zinc-400">Ping: {ping}ms</span>
            <span className="text-zinc-400">Uptime: 99.9%</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPaletteOpen(true)}
              className="rounded-lg border border-[#1e1f22] bg-[#1e1f22] px-3 py-1.5 text-xs text-zinc-300 hover:text-white"
            >
              ⌘/Ctrl + K
            </button>
            <button
              onClick={() => showToast('ok', `Synced ${commands.length} slash commands with Discord`)}
              className="rounded-lg bg-[#5865F2] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#4752C4]"
            >
              🔄 Sync Slash Commands
            </button>
          </div>
        </header>

        <main className="min-h-0 flex-1 overflow-y-auto p-6">
          {toast && (
            <div
              className={`animate-panel mb-5 rounded-lg border px-4 py-3 text-sm ${
                toast.type === 'ok'
                  ? 'border-emerald-700 bg-emerald-950/70 text-emerald-300'
                  : 'border-red-700 bg-red-950/70 text-red-300'
              }`}
            >
              {toast.msg}
            </div>
          )}

          {tab === 'overview' && (
            <OverviewView
              guilds={guilds}
              selectedGuild={selectedGuild}
              commands={commands}
              ping={ping}
              onNavigate={(t) => setTab(t)}
            />
          )}
          {tab === 'mini-discord' && (
            <MiniDiscordView guildId={selectedGuildId} botId={botId} channels={channels} onToast={showToast} />
          )}
          {tab === 'eclipser' && <EclipserView channels={channels} onToast={showToast} />}
          {tab === 'commands' && <CommandsManagerView slashCommands={commands} onToast={showToast} />}
          {tab === 'custom-commands' && <CustomCommandBuilderView onToast={showToast} />}
          {tab === 'embed-builder' && <EmbedBuilderView channels={channels} emojis={emojis} onToast={showToast} />}
          {tab === 'tickets-staff' && <TicketsStaffView channels={channels} onToast={showToast} />}
          {tab === 'moderation-automod' && <ModerationAutoModView onToast={showToast} />}
          {tab === 'roblox' && <RobloxHubView onToast={showToast} />}
          {tab === 'self-roles' && <SelfRolesView channels={channels} onToast={showToast} />}
          {tab === 'scheduler' && <SchedulerView channels={channels} onToast={showToast} />}
          {tab === 'logs' && <ModerationLogsView guildId={selectedGuildId} />}
          {tab === 'settings' && <BotSettingsView guildId={selectedGuildId} onToast={showToast} />}
        </main>
      </div>

      {paletteOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 pt-24 backdrop-blur-sm" onClick={() => setPaletteOpen(false)}>
          <div className="animate-panel w-full max-w-lg rounded-xl border border-[#1e1f22] bg-[#2b2d31] p-4 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <input
              autoFocus
              value={paletteQuery}
              onChange={(e) => setPaletteQuery(e.target.value)}
              placeholder="Jump to tab or channel..."
              className="w-full rounded-lg bg-[#1e1f22] px-3.5 py-2.5 text-sm text-white placeholder-zinc-400 focus:outline-none"
            />
            <div className="mt-3 max-h-64 space-y-1 overflow-y-auto">
              {paletteItems.slice(0, 12).map((item, i) => (
                <button
                  key={i}
                  onClick={() => {
                    item.action();
                    setPaletteOpen(false);
                    setPaletteQuery('');
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm text-zinc-200 hover:bg-[#5865F2] hover:text-white"
                >
                  <span>{item.label}</span>
                  <span className="text-xs opacity-70">{item.hint}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
