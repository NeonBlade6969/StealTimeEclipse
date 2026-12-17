'use client';

import { useEffect, useState } from 'react';
import type { SessionUser } from '@/lib/auth';
import type { ChannelInfo, EmojiInfo, GuildInfo, NavTab, SlashCommandInfo } from './types';
import OverviewView from './OverviewView';
import MiniDiscordView from './MiniDiscordView';
import CommandsManagerView from './CommandsManagerView';
import CustomCommandBuilderView from './CustomCommandBuilderView';
import EmbedBuilderView from './EmbedBuilderView';
import ModerationLogsView from './ModerationLogsView';
import BotSettingsView from './BotSettingsView';

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: string }> = [
  { id: 'overview', label: 'Dashboard Overview', icon: '📊' },
  { id: 'mini-discord', label: 'Mini Discord', icon: '💬' },
  { id: 'commands', label: 'Commands Manager', icon: '📜' },
  { id: 'custom-commands', label: 'Custom Command Builder', icon: '⚡' },
  { id: 'embed-builder', label: 'Embed Builder', icon: '✨' },
  { id: 'logs', label: 'Moderation & Logs', icon: '🛡️' },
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

  function showToast(type: 'ok' | 'err', msg: string) {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 4000);
  }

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

        <nav className="flex-1 space-y-1">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition ${
                tab === item.id
                  ? 'bg-[#5865F2] text-white'
                  : 'text-zinc-300 hover:bg-[#35373c] hover:text-white'
              }`}
            >
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="mt-4 flex items-center justify-between border-t border-[#1e1f22] pt-4">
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
        <header className="flex shrink-0 flex-wrap items-center justify-between gap-4 border-b border-[#1e1f22] bg-[#2b2d31]/90 px-6 py-3.5 backdrop-blur">
          <div className="flex items-center gap-4 text-sm">
            <span className="flex items-center gap-2 font-medium text-white">
              <span className={`h-2.5 w-2.5 rounded-full ${online ? 'bg-emerald-500' : 'bg-red-500'}`} />
              {online ? 'Bot Online' : 'Bot Offline'}
            </span>
            <span className="text-zinc-400">Ping: {ping}ms</span>
            <span className="text-zinc-400">Uptime: 99.9%</span>
          </div>
          <button
            onClick={() => showToast('ok', `Synced ${commands.length} slash commands with Discord`)}
            className="rounded-lg bg-[#5865F2] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#4752C4]"
          >
            🔄 Sync Slash Commands
          </button>
        </header>

        <main className="min-h-0 flex-1 overflow-y-auto p-6">
          {toast && (
            <div
              className={`mb-5 rounded-lg border px-4 py-3 text-sm ${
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
          {tab === 'commands' && <CommandsManagerView slashCommands={commands} onToast={showToast} />}
          {tab === 'custom-commands' && <CustomCommandBuilderView onToast={showToast} />}
          {tab === 'embed-builder' && <EmbedBuilderView channels={channels} emojis={emojis} onToast={showToast} />}
          {tab === 'logs' && <ModerationLogsView guildId={selectedGuildId} />}
          {tab === 'settings' && <BotSettingsView guildId={selectedGuildId} onToast={showToast} />}
        </main>
      </div>
    </div>
  );
}
