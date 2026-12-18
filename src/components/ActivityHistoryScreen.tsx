import { useState } from 'react';
import { History, Search } from 'lucide-react';
import type { ActivityLogEntry } from '../types/receivra';

interface ActivityHistoryScreenProps {
  logs: ActivityLogEntry[];
}

export function ActivityHistoryScreen({ logs }: ActivityHistoryScreenProps) {
  const [filter, setFilter] = useState('');

  const filtered = logs.filter(
    (l) =>
      !filter.trim() ||
      l.transactionRef.toLowerCase().includes(filter.toLowerCase()) ||
      l.actionType.toLowerCase().includes(filter.toLowerCase()) ||
      l.description.toLowerCase().includes(filter.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#F5F2E9] tracking-tight">
            Activity History
          </h1>
          <p className="text-xs sm:text-sm text-[#9FA4AC] mt-1">
            Chronological audit trail of document uploads, verifications, corrections, and exports.
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-[#8E939B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter activity log..."
            className="w-full bg-[#191D23] border border-white/10 focus:border-[#D4AF37] rounded-[4px] pl-8 pr-3 py-2 text-xs text-[#F5F2E9] outline-none"
          />
        </div>
      </div>

      <div className="bg-[#191D23] border border-white/10 rounded-[6px] divide-y divide-white/10">
        {filtered.length === 0 ? (
          <div className="py-10 text-center text-xs text-[#8E939B]">
            No activity records match your filter.
          </div>
        ) : (
          filtered.map((entry) => (
            <div
              key={entry.id}
              className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-white/[0.02]"
            >
              <div className="flex items-start gap-3">
                <div className="w-7 h-7 rounded bg-[#101318] border border-white/10 flex items-center justify-center text-[#D4AF37] shrink-0 mt-0.5">
                  <History className="w-3.5 h-3.5" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-[#F5F2E9]">
                      {entry.actionType}
                    </span>
                    <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-[#3B3424] text-[#E4C578]">
                      {entry.transactionRef}
                    </span>
                  </div>
                  <p className="text-xs text-[#B4B6B9] mt-1">{entry.description}</p>
                </div>
              </div>
              <span className="font-mono text-[11px] text-[#8E939B] shrink-0 sm:text-right">
                {entry.timestamp}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
