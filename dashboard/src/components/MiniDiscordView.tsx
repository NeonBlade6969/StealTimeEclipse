'use client';

import { useCallback, useEffect, useState } from 'react';
import type { ChannelInfo } from './types';

interface DiscordMessage {
  id: string;
  content: string;
  timestamp: string;
  author: {
    id: string;
    username: string;
    avatar: string | null;
    bot?: boolean;
  };
  embeds?: Array<{ title?: string; description?: string; color?: number }>;
  referenced_message?: { id: string; author?: { username: string }; content?: string } | null;
}

interface MemberInfo {
  user: { id: string; username: string; avatar: string | null; bot?: boolean };
  nick?: string | null;
  roles: string[];
}

export default function MiniDiscordView({
  guildId,
  botId,
  channels,
  onToast
}: {
  guildId: string;
  botId: string;
  channels: ChannelInfo[];
  onToast: (type: 'ok' | 'err', msg: string) => void;
}) {
  const textChannels = channels.filter((c) => c.type === 0 || c.type === 5);
  const [selectedChannel, setSelectedChannel] = useState<string>(textChannels[0]?.id || '');
  const [messages, setMessages] = useState<DiscordMessage[]>([]);
  const [members, setMembers] = useState<MemberInfo[]>([]);
  const [loadingMsgs, setLoadingMsgs] = useState(false);

  const [mode, setMode] = useState<'text' | 'embed' | 'component'>('text');
  const [input, setInput] = useState('');
  const [embedTitle, setEmbedTitle] = useState('');
  const [buttonLabel, setButtonLabel] = useState('Click Me');
  const [replyTo, setReplyTo] = useState<DiscordMessage | null>(null);
  const [editingMsg, setEditingMsg] = useState<DiscordMessage | null>(null);

  useEffect(() => {
    if (!selectedChannel && textChannels.length > 0) {
      setSelectedChannel(textChannels[0].id);
    }
  }, [textChannels, selectedChannel]);

  const loadMessages = useCallback(async () => {
    if (!selectedChannel) return;
    try {
      const res = await fetch(`/api/discord/messages?channelId=${selectedChannel}`);
      const data = await res.json();
      if (Array.isArray(data.messages)) setMessages(data.messages);
    } catch {
      // ignore polling errors
    }
  }, [selectedChannel]);

  useEffect(() => {
    if (!selectedChannel) return;
    setLoadingMsgs(true);
    loadMessages().finally(() => setLoadingMsgs(false));
    const timer = setInterval(loadMessages, 4000);
    return () => clearInterval(timer);
  }, [selectedChannel, loadMessages]);

  useEffect(() => {
    if (!guildId) return;
    fetch(`/api/discord/members?guildId=${guildId}`)
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.members)) setMembers(d.members);
      })
      .catch(() => {});
  }, [guildId]);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedChannel) return;

    try {
      if (editingMsg) {
        const res = await fetch('/api/discord/messages', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ channelId: selectedChannel, messageId: editingMsg.id, content: input })
        });
        if (!res.ok) throw new Error('Failed to edit message');
        setEditingMsg(null);
        setInput('');
        await loadMessages();
        return;
      }

      const payload: Record<string, unknown> = {
        channelId: selectedChannel,
        replyToMessageId: replyTo?.id
      };

      if (mode === 'text') {
        if (!input.trim()) return;
        payload.content = input;
      } else if (mode === 'embed') {
        payload.embeds = [{ title: embedTitle || 'Announcement', description: input, color: 0x7b2cbf }];
      } else {
        payload.content = input || 'Interactive message';
        payload.components = [
          {
            type: 1,
            components: [{ type: 2, style: 1, label: buttonLabel || 'Click Me', custom_id: 'mini_btn' }]
          }
        ];
      }

      const res = await fetch('/api/discord/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to send');

      setInput('');
      setEmbedTitle('');
      setReplyTo(null);
      await loadMessages();
    } catch (err) {
      onToast('err', err instanceof Error ? err.message : 'Failed to send message');
    }
  }

  async function triggerTyping() {
    if (!selectedChannel) return;
    await fetch('/api/discord/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ channelId: selectedChannel, typing: true })
    });
    onToast('ok', 'Typing indicator triggered');
  }

  async function deleteMessage(messageId: string) {
    const res = await fetch(`/api/discord/messages?channelId=${selectedChannel}&messageId=${messageId}`, {
      method: 'DELETE'
    });
    if (res.ok) {
      setMessages((prev) => prev.filter((m) => m.id !== messageId));
      onToast('ok', 'Message deleted');
    } else {
      onToast('err', 'Failed to delete message');
    }
  }

  async function reactMessage(messageId: string, emoji: string) {
    const res = await fetch('/api/discord/messages', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ channelId: selectedChannel, messageId, emoji })
    });
    if (res.ok) onToast('ok', `Reacted with ${emoji}`);
  }

  return (
    <div className="grid h-[74vh] grid-cols-12 overflow-hidden rounded-xl border border-[#1e1f22] bg-[#313338]">
      <div className="col-span-3 overflow-y-auto border-r border-[#1e1f22] bg-[#2b2d31] p-3">
        <p className="mb-2 px-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">Text Channels</p>
        <div className="space-y-0.5">
          {textChannels.map((ch) => (
            <button
              key={ch.id}
              onClick={() => setSelectedChannel(ch.id)}
              className={`flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-sm transition ${
                selectedChannel === ch.id
                  ? 'bg-[#404249] font-medium text-white'
                  : 'text-zinc-400 hover:bg-[#35373c] hover:text-zinc-200'
              }`}
            >
              <span className="text-zinc-500">#</span>
              <span className="truncate">{ch.name}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="col-span-6 flex flex-col border-r border-[#1e1f22] bg-[#313338]">
        <div className="flex items-center justify-between border-b border-[#1e1f22] px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="text-zinc-400">#</span>
            <span className="font-semibold text-white">
              {textChannels.find((c) => c.id === selectedChannel)?.name || 'select-channel'}
            </span>
          </div>
          <button
            type="button"
            onClick={triggerTyping}
            className="rounded bg-[#2b2d31] px-2.5 py-1 text-xs text-zinc-300 hover:bg-[#3b3d44]"
          >
            ⌨️ Typing
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {loadingMsgs ? (
            <p className="text-sm text-zinc-400">Loading messages...</p>
          ) : messages.length === 0 ? (
            <p className="text-sm text-zinc-400">No messages in this channel.</p>
          ) : (
            messages.map((msg) => (
              <div key={msg.id} className="group relative rounded-md px-2 py-1 hover:bg-[#2e3035]">
                {msg.referenced_message && (
                  <div className="mb-1 flex items-center gap-1.5 text-xs text-zinc-400">
                    <span>↳ Replying to @{msg.referenced_message.author?.username || 'user'}</span>
                  </div>
                )}
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#5865F2] text-xs font-bold text-white">
                    {msg.author.username.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-white">{msg.author.username}</span>
                      {msg.author.bot && (
                        <span className="rounded bg-[#5865F2] px-1.5 py-0.5 text-[10px] font-bold text-white">APP</span>
                      )}
                      <span className="text-[11px] text-zinc-500">
                        {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    {msg.content && <p className="whitespace-pre-wrap text-sm text-zinc-200">{msg.content}</p>}
                    {msg.embeds?.map((em, i) => (
                      <div key={i} className="mt-1.5 rounded bg-[#2b2d31] p-3" style={{ borderLeft: '4px solid #7B2CBF' }}>
                        {em.title && <div className="text-sm font-semibold text-white">{em.title}</div>}
                        {em.description && <div className="mt-1 whitespace-pre-wrap text-xs text-zinc-300">{em.description}</div>}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="absolute right-2 top-1 hidden gap-1 rounded border border-[#1e1f22] bg-[#2b2d31] p-1 group-hover:flex">
                  <button onClick={() => setReplyTo(msg)} className="px-1.5 text-xs text-zinc-300 hover:text-white" title="Reply">↩️</button>
                  <button onClick={() => reactMessage(msg.id, '👍')} className="px-1.5 text-xs text-zinc-300 hover:text-white" title="React">👍</button>
                  {msg.author.id === botId && (
                    <button
                      onClick={() => {
                        setEditingMsg(msg);
                        setInput(msg.content);
                      }}
                      className="px-1.5 text-xs text-zinc-300 hover:text-white"
                      title="Edit"
                    >
                      ✏️
                    </button>
                  )}
                  <button onClick={() => deleteMessage(msg.id)} className="px-1.5 text-xs text-red-400 hover:text-red-300" title="Delete">🗑️</button>
                </div>
              </div>
            ))
          )}
        </div>

        <form onSubmit={handleSend} className="border-t border-[#1e1f22] bg-[#2b2d31] p-3">
          {(replyTo || editingMsg) && (
            <div className="mb-2 flex items-center justify-between rounded bg-[#1e1f22] px-3 py-1 text-xs text-zinc-300">
              <span>{editingMsg ? 'Editing bot message' : `Replying to ${replyTo?.author.username}`}</span>
              <button
                type="button"
                onClick={() => {
                  setReplyTo(null);
                  setEditingMsg(null);
                }}
                className="text-zinc-400 hover:text-white"
              >
                ✕
              </button>
            </div>
          )}

          <div className="mb-2 flex gap-1.5">
            {(['text', 'embed', 'component'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`rounded px-2.5 py-1 text-xs font-medium capitalize ${
                  mode === m ? 'bg-[#5865F2] text-white' : 'bg-[#1e1f22] text-zinc-400 hover:text-white'
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          {mode === 'embed' && (
            <input
              value={embedTitle}
              onChange={(e) => setEmbedTitle(e.target.value)}
              placeholder="Embed title..."
              className="mb-2 w-full rounded-lg bg-[#1e1f22] px-3 py-1.5 text-sm text-white"
            />
          )}
          {mode === 'component' && (
            <input
              value={buttonLabel}
              onChange={(e) => setButtonLabel(e.target.value)}
              placeholder="Button label..."
              className="mb-2 w-full rounded-lg bg-[#1e1f22] px-3 py-1.5 text-sm text-white"
            />
          )}

          <div className="flex gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`Message #${textChannels.find((c) => c.id === selectedChannel)?.name || 'channel'} as bot...`}
              className="flex-1 rounded-lg bg-[#383a40] px-3 py-2 text-sm text-white placeholder-zinc-400 focus:outline-none"
            />
            <button type="submit" className="rounded-lg bg-[#5865F2] px-4 py-2 text-sm font-semibold text-white hover:bg-[#4752C4]">
              {editingMsg ? 'Save' : 'Send'}
            </button>
          </div>
        </form>
      </div>

      <div className="col-span-3 overflow-y-auto bg-[#2b2d31] p-3">
        <p className="mb-2 px-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
          Members ({members.length})
        </p>
        <div className="space-y-1.5">
          {members.map((m) => (
            <div key={m.user.id} className="flex items-center gap-2.5 rounded-md px-2 py-1.5 hover:bg-[#35373c]">
              <div className="relative flex h-7 w-7 items-center justify-center rounded-full bg-[#5865F2] text-[10px] font-bold text-white">
                {(m.nick || m.user.username).slice(0, 2).toUpperCase()}
                <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#2b2d31] bg-emerald-500" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm text-zinc-200">{m.nick || m.user.username}</p>
                {m.user.bot && <span className="text-[10px] text-[#5865F2]">BOT</span>}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
