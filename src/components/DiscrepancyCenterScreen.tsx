import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileSignature,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type {
  DeliveryAcceptanceStatus,
  NavSection,
  TransactionRecord,
} from '../types/receivra';
import {
  buildClarificationDraft,
  formatINR,
  verifyTransaction,
} from '../utils/verificationEngine';

interface DiscrepancyCenterScreenProps {
  transactions: TransactionRecord[];
  activeTx: TransactionRecord;
  onSelectTx: (id: string) => void;
  onUpdateTx: (id: string, patch: Partial<TransactionRecord>, logMsg?: string) => void;
  onRunVerification: (id: string) => void;
  onNavigate: (section: NavSection) => void;
}

export function DiscrepancyCenterScreen({
  transactions,
  activeTx,
  onSelectTx,
  onUpdateTx,
  onRunVerification,
  onNavigate,
}: DiscrepancyCenterScreenProps) {
  const [scope, setScope] = useState<'active' | 'all'>('active');

  const allIssues = useMemo(() => {
    return transactions.flatMap((tx) =>
      verifyTransaction(tx).issues.map((issue) => ({ tx, issue }))
    );
  }, [transactions]);

  const activeResult = verifyTransaction(activeTx);
  const displayedIssues =
    scope === 'active'
      ? activeResult.issues.map((issue) => ({ tx: activeTx, issue }))
      : allIssues;

  const remainingPoQty = Math.max(0, activeTx.poQty - activeTx.deliveredQty);

  const handleGenerateDraft = () => {
    const draft = buildClarificationDraft(activeTx, activeResult);
    onUpdateTx(
      activeTx.id,
      { clarificationDraft: draft, draftApproved: false },
      `Generated clarification draft for ${activeTx.invRef}`
    );
  };

  const handleApproveDraft = () => {
    onUpdateTx(
      activeTx.id,
      { draftApproved: true },
      `Approved clarification draft locally for ${activeTx.invRef}`
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#F5F2E9] tracking-tight">
            Discrepancy Center
          </h1>
          <p className="text-xs sm:text-sm text-[#9FA4AC] mt-1">
            Review detected mismatches, correct underlying values, confirm delivery acceptance, and
            prepare human-approved clarification drafts.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setScope('active')}
            className={`px-3 py-1.5 rounded-[4px] text-xs font-medium cursor-pointer ${
              scope === 'active'
                ? 'bg-[#3B3424] text-[#E4C578] border border-[#D4AF37]/50'
                : 'bg-[#191D23] text-[#B4B6B9] border border-white/10'
            }`}
          >
            Active ({activeTx.invRef}: {activeResult.issues.length})
          </button>
          <button
            onClick={() => setScope('all')}
            className={`px-3 py-1.5 rounded-[4px] text-xs font-medium cursor-pointer ${
              scope === 'all'
                ? 'bg-[#3B3424] text-[#E4C578] border border-[#D4AF37]/50'
                : 'bg-[#191D23] text-[#B4B6B9] border border-white/10'
            }`}
          >
            All Workspace ({allIssues.length})
          </button>
        </div>
      </div>

      {/* Issues Table */}
      <div className="bg-[#191D23] border border-white/10 rounded-[6px] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead>
              <tr className="border-b border-white/10 bg-[#101318] text-[10px] uppercase tracking-wider text-[#9FA4AC]">
                <th className="py-3 px-4">Ref</th>
                <th className="py-3 px-4">Issue Type</th>
                <th className="py-3 px-4">Affected Doc</th>
                <th className="py-3 px-4">Expected</th>
                <th className="py-3 px-4">Actual</th>
                <th className="py-3 px-4">Impact</th>
                <th className="py-3 px-4">Suggested Corrective Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10 text-xs">
              {displayedIssues.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-[#3FA672]">
                    <CheckCircle2 className="w-5 h-5 inline mr-2" />
                    No open discrepancies for this selection.
                  </td>
                </tr>
              ) : (
                displayedIssues.map(({ tx, issue }) => (
                  <tr
                    key={issue.id}
                    onClick={() => onSelectTx(tx.id)}
                    className={`cursor-pointer transition-colors ${
                      tx.id === activeTx.id ? 'bg-[#3B3424]/25' : 'hover:bg-white/[0.03]'
                    }`}
                  >
                    <td className="py-3.5 px-4 font-mono font-semibold text-[#D4AF37]">
                      {issue.transactionRef}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-[#F5F2E9]">
                      <span className="inline-flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 text-[#E4BD65] shrink-0" />
                        {issue.issueType}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-[#B4B6B9]">{issue.affectedDocument}</td>
                    <td className="py-3.5 px-4 font-mono text-[#3FA672]">{issue.expectedValue}</td>
                    <td className="py-3.5 px-4 font-mono text-[#E4BD65]">{issue.actualValue}</td>
                    <td className="py-3.5 px-4 font-mono text-[#F5F2E9]">
                      {issue.financialImpact > 0 ? formatINR(issue.financialImpact) : '—'}
                    </td>
                    <td className="py-3.5 px-4 text-[#C7C9CE] max-w-xs">{issue.suggestedAction}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Resolution Workbench for Active Transaction */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 paper-texture text-[#101318] rounded-[6px] border border-[#C6BDA6] p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold">
                Resolution Workbench — {activeTx.invRef}
              </h2>
              <p className="text-xs text-[#646970]">
                Discrepancies automatically clear only when underlying document values reconcile.
              </p>
            </div>
            <button
              onClick={() => onRunVerification(activeTx.id)}
              className="bg-[#101318] text-[#F5F2E9] hover:bg-[#191D23] text-xs font-semibold px-3.5 py-2 rounded-[4px] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#D4AF37]" />
              Reverify Transaction
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <label className="space-y-1">
              <span className="font-semibold text-[#42474E]">Invoice Billed Quantity</span>
              <input
                type="number"
                min={0}
                value={activeTx.billedQty}
                onChange={(e) => {
                  const billedQty = Math.max(0, Number(e.target.value) || 0);
                  onUpdateTx(
                    activeTx.id,
                    {
                      billedQty,
                      invoiceAmount: billedQty * activeTx.invUnitPrice,
                    },
                    `Updated ${activeTx.invRef} billed quantity to ${billedQty} units`
                  );
                }}
                className="w-full bg-white border border-[#C6BDA6] focus:border-[#97691D] rounded-[4px] px-3 py-2 font-mono outline-none"
              />
            </label>

            <label className="space-y-1">
              <span className="font-semibold text-[#42474E]">Invoice Amount (₹)</span>
              <input
                type="number"
                min={0}
                value={activeTx.invoiceAmount}
                onChange={(e) =>
                  onUpdateTx(
                    activeTx.id,
                    { invoiceAmount: Math.max(0, Number(e.target.value) || 0) },
                    `Updated ${activeTx.invRef} amount to ${formatINR(Number(e.target.value) || 0)}`
                  )
                }
                className="w-full bg-white border border-[#C6BDA6] focus:border-[#97691D] rounded-[4px] px-3 py-2 font-mono outline-none"
              />
            </label>

            <label className="space-y-1">
              <span className="font-semibold text-[#42474E]">Invoice Unit Price (₹)</span>
              <input
                type="number"
                min={0}
                value={activeTx.invUnitPrice}
                onChange={(e) => {
                  const invUnitPrice = Math.max(0, Number(e.target.value) || 0);
                  onUpdateTx(
                    activeTx.id,
                    {
                      invUnitPrice,
                      invoiceAmount: activeTx.billedQty * invUnitPrice,
                    },
                    `Updated ${activeTx.invRef} unit price to ${formatINR(invUnitPrice)}`
                  );
                }}
                className="w-full bg-white border border-[#C6BDA6] focus:border-[#97691D] rounded-[4px] px-3 py-2 font-mono outline-none"
              />
            </label>

            <label className="space-y-1">
              <span className="font-semibold text-[#42474E]">Delivery Acceptance</span>
              <select
                value={activeTx.deliveryAcceptance}
                onChange={(e) =>
                  onUpdateTx(
                    activeTx.id,
                    { deliveryAcceptance: e.target.value as DeliveryAcceptanceStatus },
                    `Set delivery acceptance to ${e.target.value} for ${activeTx.dnRef}`
                  )
                }
                className="w-full bg-white border border-[#C6BDA6] focus:border-[#97691D] rounded-[4px] px-3 py-2 outline-none"
              >
                <option value="Pending">Pending</option>
                <option value="Confirmed">Confirmed</option>
              </select>
            </label>
          </div>

          {/* Quick Resolution Helpers */}
          <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-[#D7D3C8]">
            {activeTx.billedQty !== activeTx.deliveredQty && (
              <button
                type="button"
                onClick={() =>
                  onUpdateTx(
                    activeTx.id,
                    {
                      billedQty: activeTx.deliveredQty,
                      invoiceAmount: activeTx.deliveredQty * activeTx.poUnitPrice,
                      invUnitPrice: activeTx.poUnitPrice,
                    },
                    `Corrected ${activeTx.invRef} to ${activeTx.deliveredQty} delivered units (${formatINR(
                      activeTx.deliveredQty * activeTx.poUnitPrice
                    )})`
                  )
                }
                className="px-3.5 py-2 rounded-[4px] border border-[#101318]/25 text-xs font-semibold text-[#101318] hover:bg-[#101318]/5 cursor-pointer"
              >
                Align Invoice to {activeTx.deliveredQty} Delivered Units (
                {formatINR(activeTx.deliveredQty * activeTx.poUnitPrice)})
              </button>
            )}

            {activeTx.deliveryAcceptance !== 'Confirmed' && (
              <button
                type="button"
                onClick={() =>
                  onUpdateTx(
                    activeTx.id,
                    { deliveryAcceptance: 'Confirmed' },
                    `Confirmed delivery acceptance on ${activeTx.dnRef}`
                  )
                }
                className="px-3.5 py-2 rounded-[4px] border border-[#28734E]/40 text-xs font-semibold text-[#28734E] hover:bg-[#28734E]/10 cursor-pointer"
              >
                Confirm Delivery Acceptance
              </button>
            )}

            {remainingPoQty > 0 && activeTx.poReconciledPendingQty !== remainingPoQty && (
              <button
                type="button"
                onClick={() =>
                  onUpdateTx(
                    activeTx.id,
                    { poReconciledPendingQty: remainingPoQty },
                    `Reconciled remaining ${remainingPoQty} units on ${activeTx.poRef} as pending delivery`
                  )
                }
                className="px-3.5 py-2 rounded-[4px] border border-[#97691D]/40 text-xs font-semibold text-[#7A5314] hover:bg-[#97691D]/10 cursor-pointer"
              >
                Reconcile Remaining {remainingPoQty} PO Units as Pending Delivery
              </button>
            )}
          </div>

          <label className="block space-y-1 text-xs">
            <span className="font-semibold text-[#42474E]">Human Review Notes</span>
            <textarea
              rows={2}
              value={activeTx.reviewNotes}
              onChange={(e) => onUpdateTx(activeTx.id, { reviewNotes: e.target.value })}
              placeholder="Document verification findings or buyer agreement..."
              className="w-full bg-white border border-[#C6BDA6] focus:border-[#97691D] rounded-[4px] p-2.5 text-xs outline-none"
            />
          </label>

          {activeResult.issues.length === 0 && (
            <div className="bg-[#28734E]/15 border border-[#28734E]/40 rounded-[4px] p-3 flex items-center justify-between text-xs text-[#1F5C3D]">
              <span className="font-semibold flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" />
                All discrepancies resolved!
              </span>
              <button
                onClick={() => onNavigate('readiness')}
                className="font-bold underline cursor-pointer"
              >
                View Payment Readiness →
              </button>
            </div>
          )}
        </div>

        {/* Clarification Draft Panel */}
        <div className="lg:col-span-5 bg-[#191D23] border border-white/10 rounded-[6px] p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#F5F2E9] flex items-center gap-2">
                <FileSignature className="w-4 h-4 text-[#D4AF37]" />
                Clarification Draft
              </h2>
              {activeTx.draftApproved && (
                <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded bg-[#28734E]/20 text-[#3FA672]">
                  Approved
                </span>
              )}
            </div>
            <p className="text-xs text-[#9FA4AC]">
              Generated dynamically from detected discrepancies. No real emails are sent.
            </p>

            <button
              type="button"
              onClick={handleGenerateDraft}
              className="w-full border border-[#D4AF37]/50 text-[#E9D6A0] hover:bg-[#D4AF37]/10 text-xs font-semibold py-2 rounded-[4px] inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Generate Clarification Draft
            </button>

            <textarea
              rows={10}
              value={activeTx.clarificationDraft}
              onChange={(e) =>
                onUpdateTx(activeTx.id, { clarificationDraft: e.target.value, draftApproved: false })
              }
              placeholder="Click 'Generate Clarification Draft' to create a source-grounded message..."
              className="w-full bg-[#101318] border border-white/15 focus:border-[#D4AF37] rounded-[4px] p-3 text-xs font-mono text-[#E5E3DC] leading-relaxed outline-none"
            />
          </div>

          <button
            type="button"
            disabled={!activeTx.clarificationDraft.trim()}
            onClick={handleApproveDraft}
            className="w-full gold-gradient disabled:opacity-40 disabled:cursor-not-allowed text-[#101318] font-semibold text-xs py-2.5 rounded-[4px] cursor-pointer"
          >
            {activeTx.draftApproved ? 'Clarification Draft Approved ✓' : 'Approve Clarification Draft'}
          </button>
        </div>
      </div>
    </div>
  );
}
