'use client';

import { useState } from 'react';

export default function RobloxHubView({
  onToast
}: {
  onToast: (type: 'ok' | 'err', msg: string) => void;
}) {
  const [groupId, setGroupId] = useState('34829104');
  const [placeId, setPlaceId] = useState('18923451029');
  const [announceMsg, setAnnounceMsg] = useState('');
  const [banUser, setBanUser] = useState('');

  const [rankMappings, setRankMappings] = useState([
    { rank: 'Owner (255)', role: '@Owner' },
    { rank: 'Developer (200)', role: '@Developer' },
    { rank: 'Moderator (150)', role: '@Moderator' },
    { rank: 'Tester (50)', role: '@Tester' },
    { rank: 'Partner (25)', role: '@Partner' }
  ]);

  return (
    <div className="animate-panel space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[#1e1f22] bg-[#2b2d31] p-5">
          <p className="text-xs uppercase text-zinc-400">Game Status</p>
          <p className="mt-2 text-2xl font-bold text-emerald-400">● Online</p>
          <p className="mt-1 text-xs text-zinc-400">Place ID: {placeId}</p>
        </div>
        <div className="rounded-xl border border-[#1e1f22] bg-[#2b2d31] p-5">
          <p className="text-xs uppercase text-zinc-400">Active Players</p>
          <p className="mt-2 text-2xl font-bold text-white">142</p>
          <p className="mt-1 text-xs text-zinc-400">Across 9 live servers</p>
        </div>
        <div className="rounded-xl border border-[#1e1f22] bg-[#2b2d31] p-5">
          <p className="text-xs uppercase text-zinc-400">Verified Accounts</p>
          <p className="mt-2 text-2xl font-bold text-white">318</p>
          <p className="mt-1 text-xs text-zinc-400">Synced with Group #{groupId}</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[#1e1f22] bg-[#2b2d31] p-5">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-semibold text-white">Roblox Group Rank → Discord Role Sync</h3>
            <button
              onClick={() => setRankMappings([...rankMappings, { rank: 'New Rank (10)', role: '@Member' }])}
              className="rounded bg-[#313338] px-2.5 py-1 text-xs text-white"
            >
              + Add Mapping
            </button>
          </div>
          <div className="space-y-2">
            {rankMappings.map((m, i) => (
              <div key={i} className="grid grid-cols-5 gap-2">
                <input
                  value={m.rank}
                  onChange={(e) => {
                    const n = [...rankMappings];
                    n[i].rank = e.target.value;
                    setRankMappings(n);
                  }}
                  className="col-span-2 rounded bg-[#1e1f22] px-2.5 py-1.5 text-xs text-white"
                />
                <input
                  value={m.role}
                  onChange={(e) => {
                    const n = [...rankMappings];
                    n[i].role = e.target.value;
                    setRankMappings(n);
                  }}
                  className="col-span-2 rounded bg-[#1e1f22] px-2.5 py-1.5 text-xs text-white"
                />
                <button
                  onClick={() => setRankMappings(rankMappings.filter((_, idx) => idx !== i))}
                  className="rounded bg-red-950/60 text-xs text-red-300"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
          <button
            onClick={() => onToast('ok', 'Saved Roblox rank-to-role mappings!')}
            className="mt-4 w-full rounded-lg bg-[#5865F2] py-2 text-sm font-semibold text-white"
          >
            Save &amp; Sync Roles
          </button>
        </div>

        <div className="space-y-4 rounded-xl border border-[#1e1f22] bg-[#2b2d31] p-5">
          <h3 className="text-base font-semibold text-white">In-Game Messaging &amp; Moderation</h3>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs text-zinc-400">Roblox Group ID</label>
              <input value={groupId} onChange={(e) => setGroupId(e.target.value)} className="w-full rounded bg-[#1e1f22] px-3 py-1.5 text-xs text-white" />
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-400">Roblox Place ID</label>
              <input value={placeId} onChange={(e) => setPlaceId(e.target.value)} className="w-full rounded bg-[#1e1f22] px-3 py-1.5 text-xs text-white" />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs text-zinc-400">Global In-Game Announcement</label>
            <div className="flex gap-2">
              <input value={announceMsg} onChange={(e) => setAnnounceMsg(e.target.value)} placeholder="2x Coins event starting now!" className="flex-1 rounded bg-[#1e1f22] px-3 py-2 text-xs text-white" />
              <button
                onClick={() => {
                  if (!announceMsg) return;
                  onToast('ok', `Broadcasted in-game: "${announceMsg}"`);
                  setAnnounceMsg('');
                }}
                className="rounded-lg bg-[#5865F2] px-4 py-2 text-xs font-semibold text-white"
              >
                Broadcast
              </button>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs text-zinc-400">In-Game Ban by Roblox Username</label>
            <div className="flex gap-2">
              <input value={banUser} onChange={(e) => setBanUser(e.target.value)} placeholder="RobloxUsername" className="flex-1 rounded bg-[#1e1f22] px-3 py-2 text-xs text-white" />
              <button
                onClick={() => {
                  if (!banUser) return;
                  onToast('ok', `Queued in-game ban for ${banUser}`);
                  setBanUser('');
                }}
                className="rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white"
              >
                Ban Player
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
