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

const DEFAULT_PREFIX_COMMANDS: ManagedCommand[] = [
  { name: 'embed', type: 'prefix', category: 'Admin', description: 'Send a custom embed message', enabled: true, cooldown: 3, uses: 42, role: 'Manage Messages' },
  { name: 'announce', type: 'prefix', category: 'Admin', description: 'Post an announcement to a channel', enabled: true, cooldown: 5, uses: 18, role: 'Manage Messages' },
  { name: 'setuptickets', type: 'prefix', category: 'Tickets', description: 'Configure ticket system & panel', enabled: true, cooldown: 10, uses: 7, role: 'Manage Server' },
  { name: 'ticketdropdown', type: 'prefix', category: 'Tickets', description: 'Post a ticket category dropdown panel', enabled: true, cooldown: 10, uses: 5, role: 'Manage Server' },
  { name: 'kick', type: 'prefix', category: 'Moderation', description: 'Kick a member from the server', enabled: true, cooldown: 3, uses: 12, role: 'Kick Members' },
  { name: 'ban', type: 'prefix', category: 'Moderation', description: 'Ban a member from the server', enabled: true, cooldown: 3, uses: 4, role: 'Ban Members' },
  { name: 'help', type: 'prefix', category: 'General', description: 'Show all available bot commands', enabled: true, cooldown: 2, uses: 96, role: 'Everyone' }
];

export default function CommandsManagerView({
  slashCommands,
  onToast
}: {
  slashCommands: SlashCommandInfo[];
  onToast: (type: 'ok' | 'err', msg: string) => void;
}) {
  const initialList: ManagedCommand[] = [
    ...slashCommands.map((c) => ({
      name: c.name,
      type: 'slash' as const,
      category: 'Slash',
      description: c.description,
      enabled: true,
      cooldown: 3,
      uses: Math.floor(Math.random() * 40) + 5,
      role: 'Everyone'
    })),
    ...DEFAULT_PREFIX_COMMANDS
  ];

  const [commands, setCommands] = useState<ManagedCommand[]>(initialList);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [editing, setEditing] = useState<ManagedCommand | null>(null);

  const categories = ['All', 'Slash', 'Admin', 'Tickets', 'Moderation', 'General'];
  const filtered = commands.filter(
    (c) =>
      (category === 'All' || c.category === category) &&
      (c.name.toLowerCase().includes(search.toLowerCase()) || c.description.toLowerCase().includes(search.toLowerCase()))
  );

  function toggleCommand(name: string, type: string) {
    setCommands((prev) =>
      prev.map((c) => (c.name === name && c.type === type ? { ...c, enabled: !c.enabled } : c))
    );
    onToast('ok', `Updated ${name} status`);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search commands..."
          className="w-full max-w-xs rounded-lg border border-[#1e1f22] bg-[#1e1f22] px-3 py-2 text-sm text-white placeholder-zinc-400"
        />
        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                category === cat ? 'bg-[#5865F2] text-white' : 'bg-[#2b2d31] text-zinc-300 hover:bg-[#35373c]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {filtered.map((cmd) => (
          <div key={`${cmd.type}-${cmd.name}`} className="rounded-xl border border-[#1e1f22] bg-[#2b2d31] p-4">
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
                onClick={() => toggleCommand(cmd.name, cmd.type)}
                className={`h-6 w-11 rounded-full p-0.5 transition ${cmd.enabled ? 'bg-[#5865F2]' : 'bg-zinc-700'}`}
              >
                <div className={`h-5 w-5 rounded-full bg-white transition ${cmd.enabled ? 'translate-x-5' : ''}`} />
              </button>
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-[#1e1f22] pt-3 text-xs text-zinc-400">
              <span>Role: {cmd.role} • Cooldown: {cmd.cooldown}s • Uses: {cmd.uses}</span>
              <button onClick={() => setEditing(cmd)} className="text-[#99aab5] hover:text-white">
                Edit
              </button>
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-md rounded-xl border border-[#1e1f22] bg-[#2b2d31] p-6">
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
                  setCommands((prev) =>
                    prev.map((c) => (c.name === editing.name && c.type === editing.type ? editing : c))
                  );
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
