import { Download, FileSpreadsheet, History, Printer, ShieldAlert } from 'lucide-react';
import type { NavSection, TransactionRecord } from '../types/receivra';
import {
  downloadEvidencePdf,
  exportTransactionsCsv,
  formatINR,
  verifyTransaction,
} from '../utils/verificationEngine';

interface EvidenceVaultScreenProps {
  transactions: TransactionRecord[];
  activeTx: TransactionRecord;
  onSelectTx: (id: string) => void;
  onLogEvidenceExport: (txRef: string, format: 'PDF' | 'CSV' | 'Print') => void;
  onNavigate: (section: NavSection) => void;
}

export function EvidenceVaultScreen({
  transactions,
  activeTx,
  onSelectTx,
  onLogEvidenceExport,
  onNavigate,
}: EvidenceVaultScreenProps) {
  const result = verifyTransaction(activeTx);

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#F5F2E9] tracking-tight">Evidence Vault</h1>
          <p className="text-xs sm:text-sm text-[#9FA4AC] mt-1">
            Audit-ready record preserving original values, corrections, review notes, and readiness
            status.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => onNavigate('activity')}
            className="border border-white/15 text-[#F5F2E9] hover:border-white/30 text-xs font-medium px-3.5 py-2 rounded-[4px] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <History className="w-3.5 h-3.5 text-[#D4AF37]" />
            View Transaction History
          </button>
          <button
            onClick={() => {
              onLogEvidenceExport(activeTx.invRef, 'Print');
              window.print();
            }}
            className="border border-white/15 text-[#F5F2E9] hover:border-white/30 text-xs font-medium px-3.5 py-2 rounded-[4px] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Print Summary
          </button>
          <button
            onClick={() => {
              exportTransactionsCsv([activeTx], `Receivra-Evidence-${activeTx.invRef}.csv`);
              onLogEvidenceExport(activeTx.invRef, 'CSV');
            }}
            className="border border-[#D4AF37]/50 text-[#E9D6A0] hover:bg-[#D4AF37]/10 text-xs font-semibold px-3.5 py-2 rounded-[4px] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            onClick={() => {
              downloadEvidencePdf(activeTx);
              onLogEvidenceExport(activeTx.invRef, 'PDF');
            }}
            className="gold-gradient text-[#101318] font-semibold text-xs px-4 py-2 rounded-[4px] inline-flex items-center gap-1.5 hover:brightness-105 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Download Evidence Report
          </button>
        </div>
      </div>

      {/* Transaction Selector */}
      <div className="bg-[#191D23] border border-white/10 rounded-[6px] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <label className="text-xs text-[#9FA4AC]">Select Transaction Record:</label>
          <select
            value={activeTx.id}
            onChange={(e) => onSelectTx(e.target.value)}
            className="bg-[#101318] border border-white/15 focus:border-[#D4AF37] rounded-[4px] px-3 py-1.5 text-xs text-[#F5F2E9] font-mono outline-none"
          >
            {transactions.map((t) => (
              <option key={t.id} value={t.id}>
                {t.invRef} — {t.buyerName}
              </option>
            ))}
          </select>
        </div>
        <span className="text-[11px] text-[#C5A572] flex items-center gap-1.5">
          <ShieldAlert className="w-3.5 h-3.5" />
          Prototype-generated record · Not a legally certified document
        </span>
      </div>

      {/* Evidence Record Sheet */}
      <div className="paper-texture text-[#101318] rounded-[6px] border border-[#C6BDA6] p-6 sm:p-8 space-y-6 shadow-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#D7D3C8]">
          <div>
            <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-[#8E6B23]">
              Receivra AI · Prototype Evidence Pack
            </p>
            <h2 className="text-xl font-bold text-[#101318] mt-1">
              {activeTx.invRef} — {activeTx.buyerName}
            </h2>
            <p className="text-xs text-[#5B5548]">Supplier: {activeTx.supplierName}</p>
          </div>
          <div className="text-left sm:text-right text-xs space-y-1">
            <p>
              <strong>Final Readiness:</strong>{' '}
              <span
                className={
                  result.readiness === 'Ready for Submission'
                    ? 'text-[#28734E] font-bold'
                    : 'text-[#97691D] font-bold'
                }
              >
                {result.readiness} ({result.readinessPercent}%)
              </span>
            </p>
            <p className="text-[#5B5548]">
              <strong>Last Verified:</strong> {activeTx.lastVerifiedAt || 'Not yet verified'}
            </p>
          </div>
        </div>

        {/* Original vs Corrected Values */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
          <div className="bg-white/85 border border-[#D7D3C8] rounded-[4px] p-4 space-y-2">
            <h3 className="font-bold uppercase tracking-wider text-[11px] text-[#646970]">
              Original Document Values
            </h3>
            <div className="space-y-1 font-mono text-[#42474E]">
              <p>PO Ordered Qty: {activeTx.originalValues.poQty} units</p>
              <p>Delivered Qty: {activeTx.originalValues.deliveredQty} units</p>
              <p>Original Billed Qty: {activeTx.originalValues.billedQty} units</p>
              <p>Original Invoice Amount: {formatINR(activeTx.originalValues.invoiceAmount)}</p>
              <p>Original Acceptance: {activeTx.originalValues.deliveryAcceptance}</p>
            </div>
          </div>

          <div className="bg-white/85 border border-[#D7D3C8] rounded-[4px] p-4 space-y-2">
            <h3 className="font-bold uppercase tracking-wider text-[11px] text-[#646970]">
              Current / Corrected Values
            </h3>
            <div className="space-y-1 font-mono text-[#101318]">
              <p>
                PO Ordered Qty: {activeTx.poQty} units
                {activeTx.poReconciledPendingQty > 0
                  ? ` (${activeTx.poReconciledPendingQty} pending)`
                  : ''}
              </p>
              <p>Delivered Qty: {activeTx.deliveredQty} units</p>
              <p>Current Billed Qty: {activeTx.billedQty} units</p>
              <p>Current Invoice Amount: {formatINR(activeTx.invoiceAmount)}</p>
              <p>Delivery Acceptance: {activeTx.deliveryAcceptance}</p>
            </div>
          </div>
        </div>

        {/* Discrepancies & Human Review Notes */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
          <div className="space-y-2">
            <h3 className="font-bold uppercase tracking-wider text-[11px] text-[#646970]">
              Open Discrepancies ({result.issues.length})
            </h3>
            {result.issues.length === 0 ? (
              <p className="text-[#28734E] font-semibold">
                None — all 6 verification rules passed.
              </p>
            ) : (
              <ul className="space-y-1 text-[#97691D]">
                {result.issues.map((i) => (
                  <li key={i.id}>
                    • {i.issueType}: Expected {i.expectedValue}, Actual {i.actualValue}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="space-y-2">
            <h3 className="font-bold uppercase tracking-wider text-[11px] text-[#646970]">
              Human Review Notes
            </h3>
            <p className="text-[#42474E]">
              {activeTx.reviewNotes.trim() || 'No review notes recorded.'}
            </p>
          </div>
        </div>

        {/* Clarification Draft */}
        {activeTx.clarificationDraft.trim() && (
          <div className="pt-4 border-t border-[#D7D3C8] space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="font-bold uppercase tracking-wider text-[11px] text-[#646970]">
                Clarification Draft
              </h3>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#EFEAE0] text-[#5B5548]">
                {activeTx.draftApproved ? 'Approved Locally' : 'Draft Only'}
              </span>
            </div>
            <pre className="bg-white/90 border border-[#D7D3C8] rounded-[4px] p-3.5 text-xs font-mono whitespace-pre-wrap text-[#191D23]">
              {activeTx.clarificationDraft}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
