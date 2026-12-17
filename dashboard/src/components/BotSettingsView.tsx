'use client';

import { useState } from 'react';

export default function BotSettingsView({
  guildId,
  onToast
}: {
  guildId: string;
  onToast: (type: 'ok' | 'err', msg: string) => void;
}) {
  const [status, setStatus] = useState<'online' | 'idle' | 'dnd' | 'invisible'>('online');
  const [activityType, setActivityType] = useState('Playing');
  const [activityText, setActivityText] = useState('Steal Time: Eclipse');
  const [nickname, setNickname] = useState('Steal Time Eclipse');
  const [saving, setSaving] = useState(false);

  async function saveNickname(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/discord/bot-profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ guildId, nick: nickname })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update nickname');
      onToast('ok', 'Bot server nickname updated!');
    } catch (err) {
      onToast('err', err instanceof Error ? err.message : 'Failed to update nickname');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="rounded-xl border border-[#1e1f22] bg-[#2b2d31] p-6">
        <h2 className="text-lg font-semibold text-white">Presence &amp; Activity</h2>
        <p className="mt-1 text-xs text-zinc-400">Configure how the bot appears in Discord</p>

        <div className="mt-5 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-300">Status</label>
            <div className="grid grid-cols-4 gap-2">
              {(['online', 'idle', 'dnd', 'invisible'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStatus(s)}
                  className={`rounded-lg border px-3 py-2 text-xs font-medium capitalize ${
                    status === s
                      ? 'border-[#5865F2] bg-[#5865F2]/20 text-white'
                      : 'border-[#1e1f22] bg-[#313338] text-zinc-300 hover:bg-[#3b3d44]'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-300">Activity Type</label>
              <select
                value={activityType}
                onChange={(e) => setActivityType(e.target.value)}
                className="w-full rounded-lg border border-[#1e1f22] bg-[#1e1f22] px-3 py-2 text-sm text-white"
              >
                <option>Playing</option>
                <option>Watching</option>
                <option>Listening</option>
                <option>Custom</option>
              </select>
            </div>
            <div className="col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-zinc-300">Activity Text</label>
              <input
                value={activityText}
                onChange={(e) => setActivityText(e.target.value)}
                className="w-full rounded-lg border border-[#1e1f22] bg-[#1e1f22] px-3 py-2 text-sm text-white"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => onToast('ok', `Saved presence preset: ${status} (${activityType} ${activityText})`)}
            className="w-full rounded-lg bg-[#5865F2] py-2.5 text-sm font-semibold text-white hover:bg-[#4752C4]"
          >
            Save Presence Preset
          </button>
        </div>
      </div>

      <form onSubmit={saveNickname} className="rounded-xl border border-[#1e1f22] bg-[#2b2d31] p-6">
        <h2 className="text-lg font-semibold text-white">Server Profile</h2>
        <p className="mt-1 text-xs text-zinc-400">Update the bot&apos;s nickname in the selected server</p>

        <div className="mt-5 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-300">Server Nickname</label>
            <input
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              className="w-full rounded-lg border border-[#1e1f22] bg-[#1e1f22] px-3 py-2 text-sm text-white"
              required
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-lg bg-[#5865F2] py-2.5 text-sm font-semibold text-white hover:bg-[#4752C4] disabled:opacity-50"
          >
            {saving ? 'Updating...' : 'Update Server Nickname'}
          </button>
        </div>
      </form>
    </div>
  );
}
