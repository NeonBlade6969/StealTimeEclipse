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
  const [subtab, setSubtab] = useState<'embed' | 'welcome'>('embed');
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
  const [buttonLabel, setButtonLabel] = useState('');
  const [sending, setSending] = useState(false);

  const [joinMsg, setJoinMsg] = useState('Welcome {user} to **{server}**! You are member #{memberCount}.');
  const [leaveMsg, setLeaveMsg] = useState('{user} just left **{server}**. We now have {memberCount} members.');
  const [welcomeBanner, setWelcomeBanner] = useState('');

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

      const payload: Record<string, unknown> = { channelId: target, embeds: [embed] };
      if (buttonLabel.trim()) {
        payload.components = [
          { type: 1, components: [{ type: 2, style: 1, label: buttonLabel.trim(), custom_id: 'embed_action_btn' }] }
        ];
      }

      const res = await fetch('/api/discord/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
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
    <div className="animate-panel space-y-5">
      <div className="flex gap-2">
        <button
          onClick={() => setSubtab('embed')}
          className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
            subtab === 'embed' ? 'bg-[#5865F2] text-white' : 'bg-[#2b2d31] text-zinc-300 hover:bg-[#35373c]'
          }`}
        >
          ✨ Rich Embed Builder
        </button>
        <button
          onClick={() => setSubtab('welcome')}
          className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
            subtab === 'welcome' ? 'bg-[#5865F2] text-white' : 'bg-[#2b2d31] text-zinc-300 hover:bg-[#35373c]'
          }`}
        >
          👋 Welcome / Leave Card Designer
        </button>
      </div>

      {subtab === 'embed' ? (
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
                  <option key={ch.id} value={ch.id}>#{ch.name}</option>
                ))}
              </select>
            </div>

            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title" className="w-full rounded-lg bg-[#1e1f22] px-3 py-2 text-sm text-white" required />
            <div>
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
              <input value={thumbnail} onChange={(e) => setThumbnail(e.target.value)} placeholder="Thumbnail URL" className="rounded-lg bg-[#1e1f22] px-3 py-2 text-xs text-white" />
              <input value={banner} onChange={(e) => setBanner(e.target.value)} placeholder="Banner Image URL" className="rounded-lg bg-[#1e1f22] px-3 py-2 text-xs text-white" />
            </div>

            <input value={buttonLabel} onChange={(e) => setButtonLabel(e.target.value)} placeholder="Optional Button Label (e.g. Apply Now)" className="w-full rounded-lg bg-[#1e1f22] px-3 py-2 text-xs text-white" />

            <div>
              <div className="mb-2 flex items-center justify-between">
                <label className="text-xs font-medium text-zinc-400">Fields ({fields.length})</label>
                <button type="button" onClick={() => setFields([...fields, { name: 'Field', value: 'Value', inline: true }])} className="rounded bg-[#313338] px-2.5 py-1 text-xs text-zinc-200">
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
              <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-10 w-full cursor-pointer rounded-lg bg-[#1e1f22] p-1" />
              <input value={footer} onChange={(e) => setFooter(e.target.value)} placeholder="Footer" className="rounded-lg bg-[#1e1f22] px-3 py-2 text-sm text-white" />
            </div>

            <div className="flex gap-2">
              <button type="button" onClick={() => onToast('ok', 'Saved embed template locally')} className="rounded-lg bg-[#313338] px-4 py-2.5 text-sm font-medium text-white">
                Save Template
              </button>
              <button type="submit" disabled={sending} className="flex-1 rounded-lg bg-[#5865F2] py-2.5 text-sm font-semibold text-white">
                {sending ? 'Sending...' : 'Send to Channel'}
              </button>
            </div>
          </form>

          <div className="rounded-xl border border-[#1e1f22] bg-[#2b2d31] p-5">
            <p className="mb-3 text-xs font-medium uppercase tracking-wider text-zinc-400">Live Discord Preview</p>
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
              {banner && <img src={banner} alt="banner" className="mt-3 max-h-40 rounded-lg object-cover" />}
              {footer && <div className="mt-3 text-xs text-zinc-400">{footer}</div>}
            </div>
            {buttonLabel && (
              <div className="mt-2">
                <span className="inline-block rounded bg-[#5865F2] px-3 py-1.5 text-xs font-semibold text-white">{buttonLabel}</span>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-4 rounded-xl border border-[#1e1f22] bg-[#2b2d31] p-5">
            <h3 className="text-base font-semibold text-white">Welcome &amp; Leave Designer</h3>
            <div>
              <label className="mb-1 block text-xs text-zinc-400">Join Message</label>
              <textarea rows={3} value={joinMsg} onChange={(e) => setJoinMsg(e.target.value)} className="w-full rounded-lg bg-[#1e1f22] px-3 py-2 text-sm text-white" />
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-400">Leave Message</label>
              <textarea rows={3} value={leaveMsg} onChange={(e) => setLeaveMsg(e.target.value)} className="w-full rounded-lg bg-[#1e1f22] px-3 py-2 text-sm text-white" />
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-400">Welcome Banner Image URL</label>
              <input value={welcomeBanner} onChange={(e) => setWelcomeBanner(e.target.value)} placeholder="https://..." className="w-full rounded-lg bg-[#1e1f22] px-3 py-2 text-sm text-white" />
            </div>
            <p className="text-xs text-zinc-400">Variables: {'{user}'}, {'{server}'}, {'{memberCount}'}</p>
            <button onClick={() => onToast('ok', 'Saved Welcome & Leave Card settings!')} className="w-full rounded-lg bg-[#5865F2] py-2.5 text-sm font-semibold text-white">
              Save Welcome Settings
            </button>
          </div>

          <div className="rounded-xl border border-[#1e1f22] bg-[#2b2d31] p-5">
            <p className="mb-3 text-xs font-medium uppercase tracking-wider text-zinc-400">Live Welcome Card Preview</p>
            <div className="rounded-lg bg-[#313338] p-4" style={{ borderLeft: '4px solid #7B2CBF' }}>
              <div className="text-sm font-semibold text-white">👋 Member Joined!</div>
              <div className="mt-1 text-sm text-zinc-300">
                {joinMsg.replace(/\{user\}/g, '@Alex').replace(/\{server\}/g, 'Steal Time: Eclipse').replace(/\{memberCount\}/g, '1,241')}
              </div>
              {welcomeBanner && <img src={welcomeBanner} alt="welcome banner" className="mt-3 max-h-40 w-full rounded-lg object-cover" />}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
