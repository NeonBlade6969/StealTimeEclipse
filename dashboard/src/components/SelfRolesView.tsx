'use client';

import { useState } from 'react';
import type { ChannelInfo } from './types';

interface RoleOption {
  label: string;
  roleId: string;
  emoji: string;
}

export default function SelfRolesView({
  channels,
  onToast
}: {
  channels: ChannelInfo[];
  onToast: (type: 'ok' | 'err', msg: string) => void;
}) {
  const textChannels = channels.filter((c) => c.type === 0 || c.type === 5);
  const [channelId, setChannelId] = useState(textChannels[0]?.id || '');
  const [mode, setMode] = useState<'buttons' | 'dropdown'>('buttons');
  const [title, setTitle] = useState('🎭 Pick Your Roles');
  const [description, setDescription] = useState('Click a button or select from the menu below to toggle your notification roles!');
  const [items, setItems] = useState<RoleOption[]>([
    { label: 'Updates Ping', roleId: 'updates', emoji: '📢' },
    { label: 'Giveaways Ping', roleId: 'giveaways', emoji: '🎉' },
    { label: 'Sneak Peeks', roleId: 'sneaks', emoji: '👀' }
  ]);
  const [posting, setPosting] = useState(false);

  async function postMenu(e: React.FormEvent) {
    e.preventDefault();
    const target = channelId || textChannels[0]?.id;
    if (!target) return onToast('err', 'Select a channel');
    setPosting(true);
    try {
      const components =
        mode === 'buttons'
          ? [
              {
                type: 1,
                components: items.slice(0, 5).map((it) => ({
                  type: 2,
                  style: 2,
                  label: it.label,
                  custom_id: `selfrole_${it.roleId}`,
                  ...(it.emoji ? { emoji: { name: it.emoji } } : {})
                }))
              }
            ]
          : [
              {
                type: 1,
                components: [
                  {
                    type: 3,
                    custom_id: 'selfrole_select',
                    placeholder: 'Choose your roles...',
                    min_values: 0,
                    max_values: items.length,
                    options: items.slice(0, 25).map((it) => ({
                      label: it.label,
                      value: it.roleId,
                      ...(it.emoji ? { emoji: { name: it.emoji } } : {})
                    }))
                  }
                ]
              }
            ];

      const res = await fetch('/api/discord/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          channelId: target,
          embeds: [{ title, description, color: 0x7b2cbf }],
          components
        })
      });
      if (!res.ok) throw new Error('Failed to post role menu');
      onToast('ok', 'Self-role menu posted to Discord!');
    } catch (err) {
      onToast('err', err instanceof Error ? err.message : 'Failed to post');
    } finally {
      setPosting(false);
    }
  }

  return (
    <div className="animate-panel grid gap-6 lg:grid-cols-2">
      <form onSubmit={postMenu} className="space-y-4 rounded-xl border border-[#1e1f22] bg-[#2b2d31] p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white">Self-Roles Builder</h2>
          <div className="flex gap-1.5">
            {(['buttons', 'dropdown'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`rounded-lg px-3 py-1 text-xs font-medium capitalize ${
                  mode === m ? 'bg-[#5865F2] text-white' : 'bg-[#1e1f22] text-zinc-400'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs text-zinc-400">Target Channel</label>
          <select
            value={channelId || textChannels[0]?.id || ''}
            onChange={(e) => setChannelId(e.target.value)}
            className="w-full rounded-lg bg-[#1e1f22] px-3 py-2 text-sm text-white"
          >
            {textChannels.map((c) => (
              <option key={c.id} value={c.id}>#{c.name}</option>
            ))}
          </select>
        </div>

        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title" className="w-full rounded-lg bg-[#1e1f22] px-3 py-2 text-sm text-white" />
        <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full rounded-lg bg-[#1e1f22] px-3 py-2 text-sm text-white" />

        <div>
          <div className="mb-2 flex items-center justify-between">
            <label className="text-xs text-zinc-400">Roles ({items.length})</label>
            <button type="button" onClick={() => setItems([...items, { label: 'New Role', roleId: `role_${Date.now()}`, emoji: '✨' }])} className="rounded bg-[#313338] px-2.5 py-1 text-xs text-white">
              + Add Role
            </button>
          </div>
          <div className="space-y-2">
            {items.map((it, idx) => (
              <div key={idx} className="grid grid-cols-6 gap-2">
                <input value={it.emoji} onChange={(e) => { const n = [...items]; n[idx].emoji = e.target.value; setItems(n); }} className="rounded bg-[#1e1f22] px-2 py-1 text-center text-xs text-white" />
                <input value={it.label} onChange={(e) => { const n = [...items]; n[idx].label = e.target.value; setItems(n); }} className="col-span-2 rounded bg-[#1e1f22] px-2 py-1 text-xs text-white" />
                <input value={it.roleId} onChange={(e) => { const n = [...items]; n[idx].roleId = e.target.value; setItems(n); }} placeholder="Role ID" className="col-span-2 rounded bg-[#1e1f22] px-2 py-1 text-xs text-white" />
                <button type="button" onClick={() => setItems(items.filter((_, i) => i !== idx))} className="rounded bg-red-950/60 text-xs text-red-300">✕</button>
              </div>
            ))}
          </div>
        </div>

        <button type="submit" disabled={posting} className="w-full rounded-lg bg-[#5865F2] py-2.5 text-sm font-semibold text-white">
          {posting ? 'Posting...' : 'Post Self-Role Menu'}
        </button>
      </form>

      <div className="rounded-xl border border-[#1e1f22] bg-[#2b2d31] p-5">
        <p className="mb-3 text-xs font-medium uppercase tracking-wider text-zinc-400">Live Preview</p>
        <div className="rounded-lg bg-[#313338] p-4" style={{ borderLeft: '4px solid #7B2CBF' }}>
          <div className="font-semibold text-white">{title}</div>
          <div className="mt-1 text-sm text-zinc-300">{description}</div>
        </div>
        {mode === 'buttons' ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {items.slice(0, 5).map((it, i) => (
              <span key={i} className="rounded bg-[#4e5058] px-3 py-1.5 text-xs font-medium text-white">
                {it.emoji} {it.label}
              </span>
            ))}
          </div>
        ) : (
          <div className="mt-3 rounded bg-[#1e1f22] px-3 py-2 text-xs text-zinc-400">
            Select a role ({items.length} options) ▾
          </div>
        )}
      </div>
    </div>
  );
}
