'use client';

import { useState } from 'react';
import type { SlashCommandInfo } from './types';

interface ManagedCommand {
  name: string;
  type: 'slash' | 'prefix';
  category: string;
  description: string;
  enabled: boolean;
  cooldown: number;
  uses: number;
  role: string;
}

const ALL_BOT_COMMANDS: Array<[string, string, string, string]> = [
  ['announce', 'Admin', 'Post an announcement embed to a channel', 'Manage Messages'],
  ['autorole', 'Admin', 'Configure automatic role for new members', 'Manage Server'],
  ['edit', 'Admin', 'Edit a message sent by the bot', 'Manage Messages'],
  ['embed', 'Admin', 'Send a custom embed with emoji & color support', 'Manage Messages'],
  ['role', 'Admin', 'Add or remove a role from a user', 'Manage Roles'],
  ['say', 'Admin', 'Make the bot send a plain text message', 'Manage Messages'],
  ['setbotchannel', 'Admin', 'Restrict bot commands to a specific channel', 'Manage Server'],
  ['setgreeting', 'Admin', 'Configure welcome greeting channel & message', 'Manage Server'],
  ['setmodlog', 'Admin', 'Set the moderation log channel', 'Manage Server'],
  ['stealemoji', 'Admin', 'Copy a custom emoji into this server', 'Manage Emojis'],
  ['sticky', 'Admin', 'Pin a sticky message to the bottom of a channel', 'Manage Messages'],
  ['tag', 'Admin', 'Create or send reusable server tags', 'Manage Messages'],
  ['tempvc', 'Admin', 'Configure join-to-create temporary voice channels', 'Manage Channels'],
  ['unsticky', 'Admin', 'Remove the sticky message from a channel', 'Manage Messages'],
  ['verify', 'Admin', 'Configure verification system settings', 'Manage Server'],
  ['verifypanel', 'Admin', 'Post the verification button panel', 'Manage Server'],
  ['afk', 'Community', 'Set your AFK status with an optional reason', 'Everyone'],
  ['endnow', 'Community', 'End an active giveaway immediately', 'Manage Server'],
  ['giveaway', 'Community', 'Start a new giveaway in a channel', 'Manage Server'],
  ['poll', 'Community', 'Create an interactive voting poll', 'Everyone'],
  ['remind', 'Community', 'Set a personal reminder timer', 'Everyone'],
  ['reroll', 'Community', 'Reroll winners for an ended giveaway', 'Manage Server'],
  ['starboard', 'Community', 'Configure starboard channel & threshold', 'Manage Server'],
  ['suggest', 'Community', 'Submit a suggestion for the server/game', 'Everyone'],
  ['help', 'General', 'Show all available bot commands', 'Everyone'],
  ['banlogs', 'Logs', 'View ban history for a user or server', 'Moderate Members'],
  ['case', 'Logs', 'Inspect details of a specific moderation case', 'Moderate Members'],
  ['kicklogs', 'Logs', 'View kick history for a user or server', 'Moderate Members'],
  ['modstats', 'Logs', 'View moderator action statistics', 'Moderate Members'],
  ['reason', 'Logs', 'Update the reason on an existing mod case', 'Moderate Members'],
  ['timeoutlogs', 'Logs', 'View timeout history for a user', 'Moderate Members'],
  ['viewwarnings', 'Logs', 'View active warnings for a member', 'Moderate Members'],
  ['warninglogs', 'Logs', 'View full warning logs', 'Moderate Members'],
  ['antiraid', 'Moderation', 'Toggle anti-raid protection mode', 'Administrator'],
  ['ban', 'Moderation', 'Ban a member from the server', 'Ban Members'],
  ['clearwarnings', 'Moderation', 'Clear all warnings for a member', 'Manage Server'],
  ['dehoist', 'Moderation', 'Remove hoisting characters from nicknames', 'Manage Nicknames'],
  ['kick', 'Moderation', 'Kick a member from the server', 'Kick Members'],
  ['lock', 'Moderation', 'Lock a channel so members cannot send messages', 'Manage Channels'],
  ['lockall', 'Moderation', 'Lock all public text channels', 'Administrator'],
  ['nick', 'Moderation', 'Change a member’s server nickname', 'Manage Nicknames'],
  ['note', 'Moderation', 'Add a private staff note to a user', 'Moderate Members'],
  ['notes', 'Moderation', 'View staff notes for a user', 'Moderate Members'],
  ['purge', 'Moderation', 'Bulk delete messages in a channel', 'Manage Messages'],
  ['quarantine', 'Moderation', 'Isolate a user in quarantine role', 'Moderate Members'],
  ['slowmode', 'Moderation', 'Set channel slowmode interval', 'Manage Channels'],
  ['strike', 'Moderation', 'Issue a formal moderation strike', 'Moderate Members'],
  ['tempban', 'Moderation', 'Temporarily ban a member for a duration', 'Ban Members'],
  ['timeout', 'Moderation', 'Timeout a member for a duration', 'Moderate Members'],
  ['unban', 'Moderation', 'Unban a user by ID', 'Ban Members'],
  ['unlock', 'Moderation', 'Unlock a locked channel', 'Manage Channels'],
  ['unquarantine', 'Moderation', 'Remove quarantine role from a user', 'Moderate Members'],
  ['untimeout', 'Moderation', 'Remove an active timeout from a member', 'Moderate Members'],
  ['verifyuser', 'Moderation', 'Manually verify a member', 'Moderate Members'],
  ['warn', 'Moderation', 'Warn a member and log the case', 'Moderate Members'],
  ['dailyreward', 'Roblox', 'Claim your linked Roblox daily reward', 'Everyone'],
  ['dailyrewardreset', 'Roblox', 'Reset daily reward cooldown for a user', 'Administrator'],
  ['testsword', 'Roblox', 'Test Roblox sword stats/integration', 'Everyone'],
  ['unlinkroblox', 'Roblox', 'Unlink your Roblox account from Discord', 'Everyone'],
  ['massrole', 'Roles', 'Add or remove a role from multiple users', 'Manage Roles'],
  ['roleall', 'Roles', 'Assign a role to all server members', 'Administrator'],
  ['rolecolor', 'Roles', 'Change a role’s hex color', 'Manage Roles'],
  ['rolecreate', 'Roles', 'Create a new server role', 'Manage Roles'],
  ['roledelete', 'Roles', 'Delete an existing server role', 'Manage Roles'],
  ['roleinfo', 'Roles', 'View detailed info about a role', 'Everyone'],
  ['temprole', 'Roles', 'Assign a temporary role that expires', 'Manage Roles'],
  ['duty', 'Staff', 'Toggle your on-duty staff status', 'Staff'],
  ['modmail', 'Staff', 'Send or reply to modmail messages', 'Staff'],
  ['report', 'Staff', 'Report a player or user to staff', 'Everyone'],
  ['reports', 'Staff', 'View open user reports', 'Staff'],
  ['stafflist', 'Staff', 'Display the server staff roster', 'Everyone'],
  ['adduser', 'Tickets', 'Add a user to the current ticket', 'Staff'],
  ['claim', 'Tickets', 'Claim the current ticket', 'Staff'],
  ['close', 'Tickets', 'Close and archive the current ticket', 'Staff'],
  ['priority', 'Tickets', 'Set ticket priority level', 'Staff'],
  ['removeuser', 'Tickets', 'Remove a user from the current ticket', 'Staff'],
  ['rename', 'Tickets', 'Rename the current ticket channel', 'Staff'],
  ['setuptickets', 'Tickets', 'Configure ticket category and post panel', 'Manage Server'],
  ['ticketblacklist', 'Tickets', 'Blacklist a user from opening tickets', 'Manage Server'],
  ['ticketdropdown', 'Tickets', 'Post a category dropdown ticket panel', 'Manage Server'],
  ['altcheck', 'Utility', 'Check account age for alt detection', 'Moderate Members'],
  ['avatar', 'Utility', 'Display a user’s avatar', 'Everyone'],
  ['boosters', 'Utility', 'List current server boosters', 'Everyone'],
  ['inviteleaderboard', 'Utility', 'Show top server inviters', 'Everyone'],
  ['invites', 'Utility', 'Check invite count for a user', 'Everyone'],
  ['ping', 'Utility', 'Check bot gateway & API latency', 'Everyone'],
  ['serverinfo', 'Utility', 'Display server stats and info', 'Everyone'],
  ['uptime', 'Utility', 'Show how long the bot has been online', 'Everyone'],
  ['userinfo', 'Utility', 'Display detailed info about a user', 'Everyone']
];

export default function CommandsManagerView({
  slashCommands,
  onToast
}: {
  slashCommands: SlashCommandInfo[];
  onToast: (type: 'ok' | 'err', msg: string) => void;
}) {
  const slashSet = new Set(slashCommands.map((s) => s.name));
  const initialList: ManagedCommand[] = ALL_BOT_COMMANDS.map(([name, category, description, role], idx) => ({
    name,
    type: slashSet.has(name) ? 'slash' : 'prefix',
    category,
    description,
    enabled: true,
    cooldown: category === 'Moderation' ? 3 : 5,
    uses: (idx * 7 + 11) % 95,
    role
  }));

  const [commands, setCommands] = useState<ManagedCommand[]>(initialList);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [editing, setEditing] = useState<ManagedCommand | null>(null);

  const categories = ['All', 'Admin', 'Community', 'General', 'Logs', 'Moderation', 'Roblox', 'Roles', 'Staff', 'Tickets', 'Utility'];
  const filtered = commands.filter(
    (c) =>
      (category === 'All' || c.category === category) &&
      (c.name.toLowerCase().includes(search.toLowerCase()) || c.description.toLowerCase().includes(search.toLowerCase()))
  );

  function toggleCommand(name: string) {
    setCommands((prev) => prev.map((c) => (c.name === name ? { ...c, enabled: !c.enabled } : c)));
    onToast('ok', `Updated ${name} status`);
  }

  return (
    <div className="animate-panel space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search ${commands.length} commands...`}
            className="w-64 rounded-lg border border-[#1e1f22] bg-[#1e1f22] px-3 py-2 text-sm text-white placeholder-zinc-400 focus:outline-none focus:ring-1 focus:ring-[#5865F2]"
          />
          <span className="text-xs text-zinc-400">{filtered.length} shown</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                category === cat ? 'bg-[#5865F2] text-white' : 'bg-[#2b2d31] text-zinc-300 hover:bg-[#35373c]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((cmd) => (
          <div
            key={cmd.name}
            className="rounded-xl border border-[#1e1f22] bg-[#2b2d31] p-4 transition duration-150 hover:border-[#3f4147] hover:bg-[#2f3136]"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-white">
                    {cmd.type === 'slash' ? '/' : '!'}
                    {cmd.name}
                  </span>
                  <span className="rounded bg-[#1e1f22] px-2 py-0.5 text-[10px] uppercase text-zinc-400">
                    {cmd.category}
                  </span>
                </div>
                <p className="mt-1 text-xs text-zinc-400">{cmd.description}</p>
              </div>
              <button
                onClick={() => toggleCommand(cmd.name)}
                className={`h-6 w-11 shrink-0 rounded-full p-0.5 transition ${cmd.enabled ? 'bg-[#5865F2]' : 'bg-zinc-700'}`}
              >
                <div className={`h-5 w-5 rounded-full bg-white transition ${cmd.enabled ? 'translate-x-5' : ''}`} />
              </button>
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-[#1e1f22] pt-3 text-xs text-zinc-400">
              <span>{cmd.role} • {cmd.cooldown}s • {cmd.uses} uses</span>
              <button onClick={() => setEditing(cmd)} className="text-[#99aab5] hover:text-white">
                Edit
              </button>
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="animate-panel w-full max-w-md rounded-xl border border-[#1e1f22] bg-[#2b2d31] p-6 shadow-2xl">
            <h3 className="text-lg font-semibold text-white">Edit {editing.name}</h3>
            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs text-zinc-400">Description</label>
                <input
                  value={editing.description}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                  className="w-full rounded-lg bg-[#1e1f22] px-3 py-2 text-sm text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-zinc-400">Cooldown (sec)</label>
                  <input
                    type="number"
                    value={editing.cooldown}
                    onChange={(e) => setEditing({ ...editing, cooldown: Number(e.target.value) })}
                    className="w-full rounded-lg bg-[#1e1f22] px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-zinc-400">Required Role</label>
                  <input
                    value={editing.role}
                    onChange={(e) => setEditing({ ...editing, role: e.target.value })}
                    className="w-full rounded-lg bg-[#1e1f22] px-3 py-2 text-sm text-white"
                  />
                </div>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button onClick={() => setEditing(null)} className="rounded-lg bg-zinc-700 px-4 py-2 text-sm text-white">
                Cancel
              </button>
              <button
                onClick={() => {
                  setCommands((prev) => prev.map((c) => (c.name === editing.name ? editing : c)));
                  setEditing(null);
                  onToast('ok', `Saved changes to ${editing.name}`);
                }}
                className="rounded-lg bg-[#5865F2] px-4 py-2 text-sm font-semibold text-white"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
