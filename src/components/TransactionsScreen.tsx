import { useMemo, useState } from 'react';
import { ArrowUpDown, Plus, Search, FileCheck2, AlertTriangle, FileArchive } from 'lucide-react';
import type { NavSection, ReadinessStatus, TransactionRecord } from '../types/receivra';
import { formatINR, verifyTransaction } from '../utils/verificationEngine';

interface TransactionsScreenProps {
  transactions: TransactionRecord[];
  activeTxId: string;
  searchQuery: string;
  onSelectTx: (id: string, target?: NavSection) => void;
  onOpenNewTransaction: () => void;
}

const STATUS_FILTERS: ('All' | ReadinessStatus)[] = [
  'All',
  'Ready for Submission',
  'Review Required',
  'Awaiting Acceptance',
  'Missing Documents',
];

export function TransactionsScreen({
  transactions,
  activeTxId,
  searchQuery,
  onSelectTx,
  onOpenNewTransaction,
}: TransactionsScreenProps) {
  const [statusFilter, setStatusFilter] = useState<'All' | ReadinessStatus>('All');
  const [localSearch, setLocalSearch] = useState('');
  const [sortBy, setSortBy] = useState<'date' | 'amount' | 'readiness'>('date');
  const [sortAsc, setSortAsc] = useState(false);

  const effectiveQuery = (localSearch || searchQuery).trim().toLowerCase();

  const rows = useMemo(() => {
    const enriched = transactions.map((tx) => ({
      tx,
      result: verifyTransaction(tx),
    }));

    const filtered = enriched.filter(({ tx, result }) => {
      if (statusFilter !== 'All' && result.readiness !== statusFilter) return false;
      if (!effectiveQuery) return true;
      return (
        tx.invRef.toLowerCase().includes(effectiveQuery) ||
        tx.poRef.toLowerCase().includes(effectiveQuery) ||
        tx.dnRef.toLowerCase().includes(effectiveQuery) ||
        tx.buyerName.toLowerCase().includes(effectiveQuery) ||
        tx.supplierName.toLowerCase().includes(effectiveQuery)
      );
    });

    filtered.sort((a, b) => {
      let cmp = 0;
      if (sortBy === 'amount') {
        cmp = a.tx.invoiceAmount - b.tx.invoiceAmount;
      } else if (sortBy === 'readiness') {
        cmp = a.result.readinessPercent - b.result.readinessPercent;
      } else {
        cmp = a.tx.id.localeCompare(b.tx.id);
      }
      return sortAsc ? cmp : -cmp;
    });

    return filtered;
  }, [transactions, statusFilter, effectiveQuery, sortBy, sortAsc]);

  const toggleSort = (col: 'date' | 'amount' | 'readiness') => {
    if (sortBy === col) {
      setSortAsc((p) => !p);
    } else {
      setSortBy(col);
      setSortAsc(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#F5F2E9] tracking-tight">Transactions</h1>
          <p className="text-xs sm:text-sm text-[#9FA4AC] mt-1">
            Filter, sort, and inspect all {transactions.length} B2B invoice-to-delivery records.
          </p>
        </div>

        <button
          onClick={onOpenNewTransaction}
          className="gold-gradient text-[#101318] font-semibold text-xs px-4 py-2.5 rounded-[4px] inline-flex items-center gap-1.5 hover:brightness-105 cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          New Transaction
        </button>
      </div>

      {/* Filters & Search */}
      <div className="bg-[#191D23] border border-white/10 rounded-[6px] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {STATUS_FILTERS.map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1.5 rounded-[4px] text-xs font-medium transition-colors cursor-pointer ${
                statusFilter === status
                  ? 'bg-[#3B3424] text-[#E4C578] border border-[#D4AF37]/50'
                  : 'bg-[#101318] text-[#B4B6B9] border border-white/10 hover:text-[#F5F2E9]'
              }`}
            >
              {status}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-64">
          <Search className="w-3.5 h-3.5 text-[#8E939B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder="Filter by ref, buyer, supplier..."
            className="w-full bg-[#101318] border border-white/10 focus:border-[#D4AF37] rounded-[4px] pl-8 pr-3 py-1.5 text-xs text-[#F5F2E9] outline-none"
          />
        </div>
      </div>

      {/* Table */}
      <div className="paper-texture text-[#101318] rounded-[6px] border border-[#D7D3C8] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead>
              <tr className="border-b border-[#D7D3C8] bg-[#EFEAE0]/70 text-[11px] uppercase tracking-wider text-[#5B5548]">
                <th className="py-3 px-4 font-semibold">References</th>
                <th className="py-3 px-4 font-semibold">Buyer &amp; Supplier</th>
                <th className="py-3 px-4 font-semibold">Qty (PO / DN / INV)</th>
                <th className="py-3 px-4 font-semibold">
                  <button
                    onClick={() => toggleSort('amount')}
                    className="inline-flex items-center gap-1 hover:text-[#101318] cursor-pointer"
                  >
                    Invoice Amount
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-4 font-semibold">
                  <button
                    onClick={() => toggleSort('readiness')}
                    className="inline-flex items-center gap-1 hover:text-[#101318] cursor-pointer"
                  >
                    Readiness
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-4 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DFDBD0] text-xs">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-[#646970]">
                    No transactions match the current filter.
                  </td>
                </tr>
              ) : (
                rows.map(({ tx, result }) => (
                  <tr
                    key={tx.id}
                    className={`transition-colors ${
                      tx.id === activeTxId ? 'bg-[#E9E3D3]/70' : 'hover:bg-white/60'
                    }`}
                  >
                    <td className="py-3.5 px-4">
                      <p className="font-mono font-bold text-[#101318]">{tx.invRef}</p>
                      <p className="font-mono text-[11px] text-[#646970]">
                        {tx.poRef} · {tx.dnRef}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-[#191D23]">{tx.buyerName}</p>
                      <p className="text-[11px] text-[#646970]">{tx.supplierName}</p>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[#191D23]">
                      {tx.poQty} / {tx.deliveredQty} / {tx.billedQty}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-semibold text-[#101318]">
                      {formatINR(tx.invoiceAmount)}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded text-[11px] font-semibold ${
                          result.readiness === 'Ready for Submission'
                            ? 'bg-[#28734E]/15 text-[#28734E]'
                            : result.readiness === 'Missing Documents'
                              ? 'bg-[#A63A3A]/15 text-[#A63A3A]'
                              : 'bg-[#97691D]/15 text-[#97691D]'
                        }`}
                      >
                        {result.readiness} ({result.readinessPercent}%)
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          onClick={() => onSelectTx(tx.id, 'verification')}
                          className="px-2.5 py-1 rounded bg-[#101318] text-[#F5F2E9] hover:bg-[#20252B] text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer"
                        >
                          <FileCheck2 className="w-3 h-3 text-[#D4AF37]" />
                          Verify
                        </button>
                        {result.issues.length > 0 && (
                          <button
                            onClick={() => onSelectTx(tx.id, 'discrepancies')}
                            className="px-2.5 py-1 rounded border border-[#97691D]/40 text-[#7A5314] hover:bg-[#97691D]/10 text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer"
                          >
                            <AlertTriangle className="w-3 h-3" />
                            {result.issues.length}
                          </button>
                        )}
                        <button
                          onClick={() => onSelectTx(tx.id, 'evidence')}
                          className="p-1.5 rounded border border-[#C6BDA6] text-[#42474E] hover:text-[#101318] cursor-pointer"
                          title="Open Evidence Vault"
                        >
                          <FileArchive className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
