'use client';

import { useState } from 'react';
import type { ChannelInfo } from './types';

interface ScheduledJob {
  id: string;
  channelName: string;
  frequency: 'Once' | 'Daily' | 'Weekly';
  timezone: string;
  message: string;
  nextRun: string;
}

export default function SchedulerView({
  channels,
  onToast
}: {
  channels: ChannelInfo[];
  onToast: (type: 'ok' | 'err', msg: string) => void;
}) {
  const textChannels = channels.filter((c) => c.type === 0 || c.type === 5);
  const [channelId, setChannelId] = useState(textChannels[0]?.id || '');
  const [frequency, setFrequency] = useState<'Once' | 'Daily' | 'Weekly'>('Daily');
  const [timezone, setTimezone] = useState('Asia/Kolkata (IST)');
  const [time, setTime] = useState('18:00');
  const [message, setMessage] = useState('Reminder: Claim your `!dailyreward` and check out <#1582858165903691938>!');
  const [jobs, setJobs] = useState<ScheduledJob[]>([
    {
      id: '1',
      channelName: 'announcements',
      frequency: 'Daily',
      timezone: 'UTC',
      message: 'Don’t forget to claim your daily reward in #bot-cmds!',
      nextRun: 'Tomorrow at 12:00 UTC'
    }
  ]);

  function addSchedule(e: React.FormEvent) {
    e.preventDefault();
    const ch = textChannels.find((c) => c.id === (channelId || textChannels[0]?.id));
    setJobs([
      {
        id: Date.now().toString(),
        channelName: ch?.name || 'general',
        frequency,
        timezone,
        message,
        nextRun: `${frequency} at ${time} (${timezone})`
      },
      ...jobs
    ]);
    onToast('ok', `Scheduled ${frequency.toLowerCase()} announcement for #${ch?.name || 'general'}`);
  }

  return (
    <div className="animate-panel grid gap-6 lg:grid-cols-2">
      <form onSubmit={addSchedule} className="space-y-4 rounded-xl border border-[#1e1f22] bg-[#2b2d31] p-5">
        <h2 className="text-lg font-semibold text-white">Schedule Announcement</h2>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs text-zinc-400">Channel</label>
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
          <div>
            <label className="mb-1 block text-xs text-zinc-400">Frequency</label>
            <select
              value={frequency}
              onChange={(e) => setFrequency(e.target.value as 'Once' | 'Daily' | 'Weekly')}
              className="w-full rounded-lg bg-[#1e1f22] px-3 py-2 text-sm text-white"
            >
              <option>Once</option>
              <option>Daily</option>
              <option>Weekly</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs text-zinc-400">Time</label>
            <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="w-full rounded-lg bg-[#1e1f22] px-3 py-2 text-sm text-white" />
          </div>
          <div>
            <label className="mb-1 block text-xs text-zinc-400">Timezone</label>
            <select value={timezone} onChange={(e) => setTimezone(e.target.value)} className="w-full rounded-lg bg-[#1e1f22] px-3 py-2 text-sm text-white">
              <option>Asia/Kolkata (IST)</option>
              <option>UTC</option>
              <option>America/New_York (EST)</option>
              <option>Europe/London (GMT)</option>
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs text-zinc-400">Message / Embed Text</label>
          <textarea rows={4} value={message} onChange={(e) => setMessage(e.target.value)} className="w-full rounded-lg bg-[#1e1f22] px-3 py-2 text-sm text-white" required />
        </div>

        <button type="submit" className="w-full rounded-lg bg-[#5865F2] py-2.5 text-sm font-semibold text-white hover:bg-[#4752C4]">
          + Add Scheduled Message
        </button>
      </form>

      <div className="space-y-3 rounded-xl border border-[#1e1f22] bg-[#2b2d31] p-5">
        <h3 className="text-base font-semibold text-white">Active Schedules ({jobs.length})</h3>
        {jobs.map((j) => (
          <div key={j.id} className="rounded-lg bg-[#313338] p-4">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-white">#{j.channelName} • {j.frequency}</span>
              <button onClick={() => setJobs(jobs.filter((x) => x.id !== j.id))} className="text-xs text-red-400">
                Delete
              </button>
            </div>
            <p className="mt-1 text-xs text-zinc-300">{j.message}</p>
            <p className="mt-2 text-[11px] text-zinc-400">Next run: {j.nextRun}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
