'use client';

import { useState } from 'react';

interface ArgOption {
  name: string;
  description: string;
  type: number;
}

export default function CustomCommandBuilderView({
  onToast
}: {
  onToast: (type: 'ok' | 'err', msg: string) => void;
}) {
  const [name, setName] = useState('welcome-info');
  const [trigger, setTrigger] = useState<'slash' | 'prefix'>('slash');
  const [description, setDescription] = useState('Shows welcome info for Steal Time: Eclipse');
  const [action, setAction] = useState('Send Embed');
  const [response, setResponse] = useState('Welcome {user.mention} to **{server.name}**! We now have {member.count} members.');
  const [options, setOptions] = useState<ArgOption[]>([]);
  const [publishing, setPublishing] = useState(false);

  const previewText = response
    .replace(/\{user\}/g, 'Alex')
    .replace(/\{user\.mention\}/g, '@Alex')
    .replace(/\{server\.name\}/g, 'Steal Time: Eclipse')
    .replace(/\{member\.count\}/g, '1,240')
    .replace(/\{arg1\}/g, 'example');

  async function handlePublish() {
    setPublishing(true);
    try {
      const res = await fetch('/api/discord/custom-commands', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, description, options })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to publish');
      onToast('ok', `Published /${name} to Discord!`);
    } catch (err) {
      onToast('err', err instanceof Error ? err.message : 'Failed to publish command');
    } finally {
      setPublishing(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-4 rounded-xl border border-[#1e1f22] bg-[#2b2d31] p-5">
        <h2 className="text-lg font-semibold text-white">No-Code Command Builder</h2>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs text-zinc-400">Command Name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg bg-[#1e1f22] px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-zinc-400">Trigger Type</label>
            <select
              value={trigger}
              onChange={(e) => setTrigger(e.target.value as 'slash' | 'prefix')}
              className="w-full rounded-lg bg-[#1e1f22] px-3 py-2 text-sm text-white"
            >
              <option value="slash">Slash (/)</option>
              <option value="prefix">Prefix (!)</option>
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs text-zinc-400">Description</label>
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-lg bg-[#1e1f22] px-3 py-2 text-sm text-white"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs text-zinc-400">Action</label>
          <select
            value={action}
            onChange={(e) => setAction(e.target.value)}
            className="w-full rounded-lg bg-[#1e1f22] px-3 py-2 text-sm text-white"
          >
            <option>Send Text</option>
            <option>Send Embed</option>
            <option>Add/Remove Role</option>
            <option>Kick/Ban/Timeout</option>
            <option>Random Response Picker</option>
            <option>DM User</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs text-zinc-400">Response Template</label>
          <textarea
            rows={4}
            value={response}
            onChange={(e) => setResponse(e.target.value)}
            className="w-full rounded-lg bg-[#1e1f22] px-3 py-2 text-sm text-white"
          />
          <p className="mt-1 text-[11px] text-zinc-400">
            Variables: {'{user}'}, {'{user.mention}'}, {'{server.name}'}, {'{member.count}'}, {'{arg1}'}
          </p>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <label className="text-xs text-zinc-400">Arguments ({options.length})</label>
            <button
              type="button"
              onClick={() => setOptions([...options, { name: 'arg', description: 'Argument', type: 3 }])}
              className="rounded bg-[#313338] px-2.5 py-1 text-xs text-zinc-200 hover:bg-[#3b3d44]"
            >
              + Add Argument
            </button>
          </div>
          {options.map((opt, idx) => (
            <div key={idx} className="mb-2 grid grid-cols-3 gap-2">
              <input
                value={opt.name}
                onChange={(e) => {
                  const next = [...options];
                  next[idx].name = e.target.value;
                  setOptions(next);
                }}
                placeholder="name"
                className="rounded bg-[#1e1f22] px-2 py-1 text-xs text-white"
              />
              <select
                value={opt.type}
                onChange={(e) => {
                  const next = [...options];
                  next[idx].type = Number(e.target.value);
                  setOptions(next);
                }}
                className="rounded bg-[#1e1f22] px-2 py-1 text-xs text-white"
              >
                <option value={3}>String</option>
                <option value={4}>Number</option>
                <option value={6}>User</option>
                <option value={7}>Channel</option>
              </select>
              <button
                type="button"
                onClick={() => setOptions(options.filter((_, i) => i !== idx))}
                className="rounded bg-red-950/60 text-xs text-red-300"
              >
                Remove
              </button>
            </div>
          ))}
        </div>

        <div className="flex gap-2 pt-2">
          <button
            type="button"
            onClick={() => onToast('ok', `Saved draft for ${name}`)}
            className="flex-1 rounded-lg bg-[#313338] py-2 text-sm font-medium text-white hover:bg-[#3b3d44]"
          >
            Save Draft
          </button>
          <button
            type="button"
            disabled={publishing}
            onClick={handlePublish}
            className="flex-1 rounded-lg bg-[#5865F2] py-2 text-sm font-semibold text-white hover:bg-[#4752C4] disabled:opacity-50"
          >
            {publishing ? 'Publishing...' : 'Publish to Discord'}
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-[#1e1f22] bg-[#2b2d31] p-5">
        <p className="mb-3 text-xs font-medium uppercase tracking-wider text-zinc-400">Live Discord Preview</p>
        <div className="rounded-lg bg-[#313338] p-4">
          <div className="mb-2 text-xs text-zinc-400">
            Used <span className="rounded bg-[#5865F2]/20 px-1.5 py-0.5 text-[#99aab5]">{trigger === 'slash' ? `/${name}` : `!${name}`}</span>
          </div>
          {action === 'Send Embed' ? (
            <div className="rounded bg-[#2b2d31] p-3" style={{ borderLeft: '4px solid #5865F2' }}>
              <div className="text-sm font-semibold text-white">{name}</div>
              <div className="mt-1 whitespace-pre-wrap text-sm text-zinc-300">{previewText}</div>
            </div>
          ) : (
            <p className="whitespace-pre-wrap text-sm text-zinc-200">{previewText}</p>
          )}
        </div>
      </div>
    </div>
  );
}
