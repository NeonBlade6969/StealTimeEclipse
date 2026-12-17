'use client';

import { useEffect, useRef, useState } from 'react';
import type { ChannelInfo } from './types';

interface ApiProfile {
  id: string;
  name: string;
  provider: 'groq' | 'gemini';
  model: string;
  apiKey: string;
}

interface EclipserMessage {
  role: 'user' | 'assistant';
  content: string;
  imagePreview?: string;
  imageBase64?: string;
  imageMime?: string;
  actionPayload?: Record<string, unknown> | null;
  actionExecuted?: boolean;
}

const GROQ_MODELS = [
  'llama-3.3-70b-versatile',
  'llama-3.1-8b-instant',
  'meta-llama/llama-4-scout-17b-16e-instruct',
  'mixtral-8x7b-32768'
];

const GEMINI_MODELS = [
  'gemini-2.5-flash-lite',
  'gemini-3.5-flash-lite',
  'gemini-2.5-flash',
  'gemini-2.5-pro'
];

function extractAction(text: string): Record<string, unknown> | null {
  const match = text.match(/```action\s*([\s\S]*?)```/);
  if (!match) return null;
  try {
    return JSON.parse(match[1].trim()) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export default function EclipserView({
  channels,
  onToast
}: {
  channels: ChannelInfo[];
  onToast: (type: 'ok' | 'err', msg: string) => void;
}) {
  const textChannels = channels.filter((c) => c.type === 0 || c.type === 5);
  const [profiles, setProfiles] = useState<ApiProfile[]>([]);
  const [activeProfileId, setActiveProfileId] = useState<string>('');
  const [provider, setProvider] = useState<'groq' | 'gemini'>('gemini');
  const [model, setModel] = useState('gemini-2.5-flash-lite');
  const [apiKey, setApiKey] = useState('');
  const [profileName, setProfileName] = useState('My Key');
  const [autoExec, setAutoExec] = useState(true);

  const [messages, setMessages] = useState<EclipserMessage[]>([
    {
      role: 'assistant',
      content:
        "Hey! I'm **Eclipser**, your AI co-pilot. Ask me to send embeds, set up ticket dropdowns, post announcements, or create slash commands—and you can attach images too!"
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [pendingImg, setPendingImg] = useState<{ preview: string; base64: string; mime: string } | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('eclipser_profiles');
      if (saved) {
        const parsed = JSON.parse(saved) as ApiProfile[];
        setProfiles(parsed);
        if (parsed.length > 0) {
          setActiveProfileId(parsed[0].id);
          setProvider(parsed[0].provider);
          setModel(parsed[0].model);
          setApiKey(parsed[0].apiKey);
        }
      }
    } catch {
      // ignore
    }
  }, []);

  function saveProfile() {
    if (!apiKey.trim()) return onToast('err', 'Enter an API key first');
    const nextProfile: ApiProfile = {
      id: Date.now().toString(),
      name: profileName.trim() || `${provider.toUpperCase()} Key`,
      provider,
      model,
      apiKey: apiKey.trim()
    };
    const updated = [nextProfile, ...profiles];
    setProfiles(updated);
    setActiveProfileId(nextProfile.id);
    localStorage.setItem('eclipser_profiles', JSON.stringify(updated));
    onToast('ok', `Saved profile "${nextProfile.name}"`);
  }

  function selectProfile(id: string) {
    setActiveProfileId(id);
    const found = profiles.find((p) => p.id === id);
    if (found) {
      setProvider(found.provider);
      setModel(found.model);
      setApiKey(found.apiKey);
    }
  }

  function deleteProfile(id: string) {
    const updated = profiles.filter((p) => p.id !== id);
    setProfiles(updated);
    localStorage.setItem('eclipser_profiles', JSON.stringify(updated));
    if (activeProfileId === id) setActiveProfileId('');
  }

  function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const [header, base64] = dataUrl.split(',');
      const mime = header.match(/data:(.*?);/)?.[1] || 'image/png';
      setPendingImg({ preview: dataUrl, base64, mime });
    };
    reader.readAsDataURL(file);
  }

  async function executeAction(action: Record<string, unknown>, msgIdx: number) {
    const kind = action.action as string;
    try {
      if (kind === 'send_embed') {
        const res = await fetch('/api/discord/embed', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(action)
        });
        if (!res.ok) throw new Error('Failed to send embed');
        onToast('ok', 'Eclipser sent the embed to Discord!');
      } else if (kind === 'post_ticket_dropdown') {
        const res = await fetch('/api/discord/ticket-dropdown', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(action)
        });
        if (!res.ok) throw new Error('Failed to post ticket dropdown');
        onToast('ok', 'Eclipser posted the ticket dropdown!');
      } else if (kind === 'send_message') {
        const res = await fetch('/api/discord/messages', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(action)
        });
        if (!res.ok) throw new Error('Failed to send message');
        onToast('ok', 'Eclipser sent the message!');
      } else if (kind === 'publish_command') {
        const res = await fetch('/api/discord/custom-commands', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(action)
        });
        if (!res.ok) throw new Error('Failed to publish command');
        onToast('ok', `Eclipser published /${action.name}!`);
      }

      setMessages((prev) =>
        prev.map((m, i) => (i === msgIdx ? { ...m, actionExecuted: true } : m))
      );
    } catch (err) {
      onToast('err', err instanceof Error ? err.message : 'Action failed');
    }
  }

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if ((!input.trim() && !pendingImg) || loading) return;
    if (!apiKey.trim()) return onToast('err', 'Please enter or select an API key first');

    const userMsg: EclipserMessage = {
      role: 'user',
      content: input.trim(),
      imagePreview: pendingImg?.preview,
      imageBase64: pendingImg?.base64,
      imageMime: pendingImg?.mime
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setPendingImg(null);
    setLoading(true);
    setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);

    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider,
          apiKey,
          model,
          channels: textChannels.map((c) => ({ id: c.id, name: c.name })),
          messages: nextMessages.map((m) => ({
            role: m.role,
            content: m.content,
            imageBase64: m.imageBase64,
            imageMime: m.imageMime
          }))
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'AI request failed');

      const actionPayload = extractAction(data.reply);
      const aiMsg: EclipserMessage = {
        role: 'assistant',
        content: data.reply,
        actionPayload,
        actionExecuted: false
      };

      const updated = [...nextMessages, aiMsg];
      setMessages(updated);
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);

      if (actionPayload && autoExec) {
        await executeAction(actionPayload, updated.length - 1);
      }
    } catch (err) {
      onToast('err', err instanceof Error ? err.message : 'Eclipser error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="animate-panel grid h-[calc(100vh-8.5rem)] min-h-0 grid-cols-12 gap-4">
      <div className="col-span-4 flex min-h-0 flex-col space-y-4 overflow-y-auto rounded-xl border border-[#1e1f22] bg-[#2b2d31] p-5">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 animate-pulse rounded-full bg-gradient-to-tr from-[#5865F2] via-purple-500 to-fuchsia-400 shadow-lg shadow-purple-500/30" />
          <div>
            <h2 className="text-lg font-bold text-white">Eclipser AI</h2>
            <p className="text-xs text-zinc-400">Autonomous Bot Co-Pilot</p>
          </div>
        </div>

        <div className="space-y-3 border-t border-[#1e1f22] pt-4">
          <label className="block text-xs font-medium text-zinc-400">Provider</label>
          <div className="grid grid-cols-2 gap-2">
            {(['gemini', 'groq'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => {
                  setProvider(p);
                  setModel(p === 'gemini' ? GEMINI_MODELS[0] : GROQ_MODELS[0]);
                }}
                className={`rounded-lg py-2 text-xs font-semibold uppercase transition ${
                  provider === p ? 'bg-[#5865F2] text-white' : 'bg-[#1e1f22] text-zinc-400 hover:text-white'
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-400">Model</label>
            <select
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="mb-2 w-full rounded-lg bg-[#1e1f22] px-3 py-2 text-xs text-white"
            >
              {(provider === 'gemini' ? GEMINI_MODELS : GROQ_MODELS).map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
            <input
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder="Or type custom model ID..."
              className="w-full rounded-lg bg-[#1e1f22] px-3 py-1.5 text-xs text-zinc-300"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-400">API Key</label>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder={provider === 'gemini' ? 'AIza...' : 'gsk_...'}
              className="w-full rounded-lg bg-[#1e1f22] px-3 py-2 text-xs text-white"
            />
          </div>

          <div className="flex gap-2">
            <input
              value={profileName}
              onChange={(e) => setProfileName(e.target.value)}
              placeholder="Profile name"
              className="flex-1 rounded-lg bg-[#1e1f22] px-3 py-1.5 text-xs text-white"
            />
            <button
              type="button"
              onClick={saveProfile}
              className="rounded-lg bg-[#313338] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#3b3d44]"
            >
              Save Profile
            </button>
          </div>

          <label className="flex items-center gap-2 pt-1 text-xs text-zinc-300">
            <input type="checkbox" checked={autoExec} onChange={(e) => setAutoExec(e.target.checked)} />
            Auto-execute bot actions from Eclipser
          </label>
        </div>

        {profiles.length > 0 && (
          <div className="space-y-2 border-t border-[#1e1f22] pt-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Saved Profiles</p>
            {profiles.map((p) => (
              <div
                key={p.id}
                className={`flex items-center justify-between rounded-lg px-3 py-2 text-xs ${
                  activeProfileId === p.id ? 'bg-[#5865F2]/20 ring-1 ring-[#5865F2]' : 'bg-[#1e1f22]'
                }`}
              >
                <button type="button" onClick={() => selectProfile(p.id)} className="text-left">
                  <div className="font-semibold text-white">{p.name}</div>
                  <div className="text-[10px] text-zinc-400">{p.provider} • {p.model}</div>
                </button>
                <button type="button" onClick={() => deleteProfile(p.id)} className="text-red-400 hover:text-red-300">
                  ✕
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="col-span-8 flex min-h-0 flex-col overflow-hidden rounded-xl border border-[#1e1f22] bg-[#313338]">
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
          {messages.map((m, idx) => (
            <div key={idx} className={`animate-panel flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm ${
                  m.role === 'user' ? 'bg-[#5865F2] text-white' : 'bg-[#2b2d31] text-zinc-200'
                }`}
              >
                {m.imagePreview && (
                  <img src={m.imagePreview} alt="upload" className="mb-2 max-h-48 rounded-lg object-contain" />
                )}
                <div className="whitespace-pre-wrap">{m.content}</div>
                {m.actionPayload && (
                  <div className="mt-3 flex items-center justify-between gap-3 rounded-lg border border-[#1e1f22] bg-[#1e1f22] px-3 py-2 text-xs">
                    <span className="text-zinc-300">⚡ Action: {String(m.actionPayload.action)}</span>
                    {m.actionExecuted ? (
                      <span className="font-semibold text-emerald-400">✓ Executed</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => executeAction(m.actionPayload!, idx)}
                        className="rounded bg-[#5865F2] px-2.5 py-1 font-semibold text-white"
                      >
                        Run Now
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex items-center gap-2 text-xs text-zinc-400">
              <span className="h-2 w-2 animate-bounce rounded-full bg-[#5865F2]" />
              <span>Eclipser is thinking...</span>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <form onSubmit={handleSend} className="shrink-0 border-t border-[#1e1f22] bg-[#2b2d31] p-3">
          {pendingImg && (
            <div className="mb-2 flex items-center gap-2 rounded-lg bg-[#1e1f22] p-2">
              <img src={pendingImg.preview} alt="preview" className="h-12 w-12 rounded object-cover" />
              <span className="flex-1 text-xs text-zinc-300">Image attached</span>
              <button type="button" onClick={() => setPendingImg(null)} className="text-xs text-red-400">
                Remove
              </button>
            </div>
          )}
          <div className="flex items-center gap-2">
            <label className="cursor-pointer rounded-lg bg-[#383a40] px-3 py-2 text-sm text-zinc-300 hover:bg-[#404249]" title="Attach image">
              🖼️
              <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
            </label>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask Eclipser to build an embed, setup tickets, or create a command..."
              className="flex-1 rounded-lg bg-[#383a40] px-3 py-2 text-sm text-white placeholder-zinc-400 focus:outline-none focus:ring-1 focus:ring-[#5865F2]"
            />
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-[#5865F2] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#4752C4] disabled:opacity-50"
            >
              Send
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
