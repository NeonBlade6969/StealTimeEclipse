'use client';

import { useState } from 'react';
import type { ChannelInfo, EmojiInfo } from './types';

interface EmbedField {
  name: string;
  value: string;
  inline: boolean;
}

export default function EmbedBuilderView({
  channels,
  emojis,
  onToast
}: {
  channels: ChannelInfo[];
  emojis: EmojiInfo[];
  onToast: (type: 'ok' | 'err', msg: string) => void;
}) {
  const textChannels = channels.filter((c) => c.type === 0 || c.type === 5);
  const [channelId, setChannelId] = useState(textChannels[0]?.id || '');
  const [title, setTitle] = useState(':Partner: Steal Time: Eclipse — Partner Requirements');
  const [description, setDescription] = useState(
    'Want to become an official content creator for **Steal Time: Eclipse**? Meet the requirements for at least one platform below to apply!'
  );
  const [color, setColor] = useState('#7B2CBF');
  const [footer, setFooter] = useState('Steal Time: Eclipse');
  const [thumbnail, setThumbnail] = useState('');
  const [banner, setBanner] = useState('');
  const [fields, setFields] = useState<EmbedField[]>([]);
  const [sending, setSending] = useState(false);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const target = channelId || textChannels[0]?.id;
    if (!target) return onToast('err', 'Select a channel first');
    setSending(true);
    try {
      const cleanHex = color.replace(/^#/, '');
      const colorInt = /^[0-9a-fA-F]{6}$/.test(cleanHex) ? parseInt(cleanHex, 16) : 0x7b2cbf;
      const embed: Record<string, unknown> = {
        title,
        description,
        color: colorInt,
        footer: { text: footer || 'Steal Time: Eclipse' }
      };
      if (thumbnail) embed.thumbnail = { url: thumbnail };
      if (banner) embed.image = { url: banner };
      if (fields.length > 0) embed.fields = fields;

      const res = await fetch('/api/discord/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ channelId: target, embeds: [embed] })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to send embed');
      onToast('ok', 'Rich embed sent to Discord!');
    } catch (err) {
      onToast('err', err instanceof Error ? err.message : 'Failed to send embed');
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <form onSubmit={handleSend} className="space-y-4 rounded-xl border border-[#1e1f22] bg-[#2b2d31] p-5">
        <div>
          <label className="mb-1 block text-xs font-medium text-zinc-400">Target Channel</label>
          <select
            value={channelId || textChannels[0]?.id || ''}
            onChange={(e) => setChannelId(e.target.value)}
            className="w-full rounded-lg bg-[#1e1f22] px-3 py-2 text-sm text-white"
          >
            {textChannels.map((ch) => (
              <option key={ch.id} value={ch.id}>
                #{ch.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-zinc-400">Title</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} className="w-full rounded-lg bg-[#1e1f22] px-3 py-2 text-sm text-white" required />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-zinc-400">Description</label>
          <textarea rows={5} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full rounded-lg bg-[#1e1f22] px-3 py-2 text-sm text-white" required />
          {emojis.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {emojis.slice(0, 12).map((em) => (
                <button
                  type="button"
                  key={em.id}
                  onClick={() => setDescription((d) => `${d} :${em.name}:`)}
                  className="rounded bg-[#313338] px-2 py-0.5 text-xs text-zinc-300 hover:bg-[#3b3d44]"
                >
                  :{em.name}:
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-400">Thumbnail URL</label>
            <input value={thumbnail} onChange={(e) => setThumbnail(e.target.value)} placeholder="https://..." className="w-full rounded-lg bg-[#1e1f22] px-3 py-2 text-xs text-white" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-400">Banner URL</label>
            <input value={banner} onChange={(e) => setBanner(e.target.value)} placeholder="https://..." className="w-full rounded-lg bg-[#1e1f22] px-3 py-2 text-xs text-white" />
          </div>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <label className="text-xs font-medium text-zinc-400">Fields ({fields.length})</label>
            <button
              type="button"
              onClick={() => setFields([...fields, { name: 'Field', value: 'Value', inline: true }])}
              className="rounded bg-[#313338] px-2.5 py-1 text-xs text-zinc-200 hover:bg-[#3b3d44]"
            >
              + Add Field
            </button>
          </div>
          {fields.map((f, i) => (
            <div key={i} className="mb-2 grid grid-cols-5 gap-2">
              <input value={f.name} onChange={(e) => { const n = [...fields]; n[i].name = e.target.value; setFields(n); }} className="col-span-2 rounded bg-[#1e1f22] px-2 py-1 text-xs text-white" />
              <input value={f.value} onChange={(e) => { const n = [...fields]; n[i].value = e.target.value; setFields(n); }} className="col-span-2 rounded bg-[#1e1f22] px-2 py-1 text-xs text-white" />
              <button type="button" onClick={() => setFields(fields.filter((_, idx) => idx !== i))} className="rounded bg-red-950/60 text-xs text-red-300">✕</button>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-400">Color</label>
            <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-10 w-full cursor-pointer rounded-lg bg-[#1e1f22] p-1" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-400">Footer</label>
            <input value={footer} onChange={(e) => setFooter(e.target.value)} className="w-full rounded-lg bg-[#1e1f22] px-3 py-2 text-sm text-white" />
          </div>
        </div>

        <button type="submit" disabled={sending} className="w-full rounded-lg bg-[#5865F2] py-2.5 text-sm font-semibold text-white hover:bg-[#4752C4] disabled:opacity-50">
          {sending ? 'Sending...' : 'Send to Channel'}
        </button>
      </form>

      <div className="rounded-xl border border-[#1e1f22] bg-[#2b2d31] p-5">
        <p className="mb-3 text-xs font-medium uppercase tracking-wider text-zinc-400">Live Preview</p>
        <div className="rounded-lg bg-[#313338] p-4" style={{ borderLeft: `4px solid ${color}` }}>
          <div className="mb-2 font-semibold text-white">{title || 'Embed Title'}</div>
          <div className="whitespace-pre-wrap text-sm text-zinc-300">{description || 'Embed description...'}</div>
          {fields.length > 0 && (
            <div className="mt-3 grid grid-cols-2 gap-2">
              {fields.map((f, i) => (
                <div key={i}>
                  <div className="text-xs font-semibold text-white">{f.name}</div>
                  <div className="text-xs text-zinc-300">{f.value}</div>
                </div>
              ))}
            </div>
          )}
          {footer && <div className="mt-3 text-xs text-zinc-400">{footer}</div>}
        </div>
      </div>
    </div>
  );
}
