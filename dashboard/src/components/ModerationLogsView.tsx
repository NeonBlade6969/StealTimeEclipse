'use client';

import { useEffect, useState } from 'react';
import type { AuditLogEntry } from './types';

export default function ModerationLogsView({ guildId }: { guildId: string }) {
  const [entries, setEntries] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!guildId) return;
    setLoading(true);
    fetch(`/api/discord/audit-logs?guildId=${guildId}`)
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.entries)) setEntries(d.entries);
      })
      .finally(() => setLoading(false));
  }, [guildId]);

  return (
    <div className="rounded-xl border border-[#1e1f22] bg-[#2b2d31] p-5">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-white">Moderation &amp; Audit Logs</h2>
          <p className="text-xs text-zinc-400">Recent Discord server audit log events</p>
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-zinc-400">Loading audit logs...</p>
      ) : entries.length === 0 ? (
        <p className="text-sm text-zinc-400">No audit log entries found (or bot lacks View Audit Log permission).</p>
      ) : (
        <div className="space-y-2">
          {entries.map((entry) => (
            <div key={entry.id} className="flex items-center justify-between rounded-lg bg-[#313338] px-4 py-3 text-sm">
              <div>
                <span className="font-medium text-white">Action #{entry.action_type}</span>
                {entry.reason && <span className="ml-2 text-xs text-zinc-400">— {entry.reason}</span>}
              </div>
              <span className="text-xs text-zinc-400">User: {entry.user_id || 'Unknown'}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
