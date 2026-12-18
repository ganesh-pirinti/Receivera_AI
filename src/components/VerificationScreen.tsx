import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Play,
  AlertTriangle,
  CheckCircle2,
  ShieldCheck,
  ScanLine,
  ArrowRight,
  Cpu,
} from 'lucide-react';
import type {
  DeliveryAcceptanceStatus,
  NavSection,
  TransactionRecord,
} from '../types/receivra';
import { formatINR, verifyTransaction } from '../utils/verificationEngine';

interface VerificationScreenProps {
  transactions: TransactionRecord[];
  activeTx: TransactionRecord;
  onSelectTx: (id: string) => void;
  onUpdateTx: (id: string, patch: Partial<TransactionRecord>, logMsg?: string) => void;
  onRunVerification: (id: string) => void;
  onNavigate: (section: NavSection) => void;
}

export function VerificationScreen({
  transactions,
  activeTx,
  onSelectTx,
  onUpdateTx,
  onRunVerification,
  onNavigate,
}: VerificationScreenProps) {
  const [scanning, setScanning] = useState(false);

  const result = verifyTransaction(activeTx);
  const mf = result.mismatchedFields;

  const handleScanAndVerify = () => {
    setScanning(true);
    setTimeout(() => {
      setScanning(false);
      onRunVerification(activeTx.id);
    }, 750);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-semibold text-[#F5F2E9] tracking-tight">
              Invoice Verification Engine
            </h1>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-[#20252B] border border-[#C5A572]/40 text-[10px] font-semibold uppercase tracking-wider text-[#D4AF37]">
              <Cpu className="w-3 h-3" />
              Rule-Based Prototype
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#9FA4AC] mt-1">
            Deterministic TypeScript 3-way comparison across Purchase Order, Delivery Note, and
            Invoice.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={activeTx.id}
            onChange={(e) => onSelectTx(e.target.value)}
            className="bg-[#191D23] border border-white/15 focus:border-[#D4AF37] rounded-[4px] px-3 py-2 text-xs text-[#F5F2E9] font-mono outline-none"
          >
            {transactions.map((t) => (
              <option key={t.id} value={t.id}>
                {t.invRef} — {t.buyerName}
              </option>
            ))}
          </select>

          <button
            onClick={handleScanAndVerify}
            disabled={scanning}
            className="gold-gradient text-[#101318] font-semibold text-xs sm:text-sm px-5 py-2.5 rounded-[4px] inline-flex items-center gap-2 hover:brightness-105 disabled:opacity-70 cursor-pointer shadow-md shadow-[#D4AF37]/15"
          >
            {scanning ? (
              <>
                <ScanLine className="w-4 h-4 animate-pulse" />
                Scanning Records...
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                Run Verification
              </>
            )}
          </button>
        </div>
      </div>

      {/* Verification Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#191D23] border border-white/10 rounded-[6px] p-4">
          <p className="text-xs text-[#9FA4AC]">Quantity Mismatch</p>
          <p
            className={`text-2xl font-semibold font-mono mt-2 ${
              result.quantityMismatch > 0 ? 'text-[#E4BD65]' : 'text-[#3FA672]'
            }`}
          >
            {result.quantityMismatch} {result.quantityMismatch === 1 ? 'unit' : 'units'}
          </p>
        </div>

        <div className="bg-[#191D23] border border-white/10 rounded-[6px] p-4">
          <p className="text-xs text-[#9FA4AC]">Potential Overbilling</p>
          <p
            className={`text-2xl font-semibold font-mono mt-2 ${
              result.potentialOverbilling > 0 ? 'text-[#E4BD65]' : 'text-[#3FA672]'
            }`}
          >
            {formatINR(result.potentialOverbilling)}
          </p>
        </div>

        <div className="bg-[#191D23] border border-white/10 rounded-[6px] p-4">
          <p className="text-xs text-[#9FA4AC]">Delivery Acceptance</p>
          <p
            className={`text-lg font-semibold mt-2.5 ${
              activeTx.deliveryAcceptance === 'Confirmed' ? 'text-[#3FA672]' : 'text-[#E4BD65]'
            }`}
          >
            {activeTx.deliveryAcceptance === 'Confirmed' ? 'Confirmed' : 'Missing / Pending'}
          </p>
        </div>

        <div className="bg-[#191D23] border border-white/10 rounded-[6px] p-4">
          <p className="text-xs text-[#9FA4AC]">Verification Status</p>
          <p
            className={`text-lg font-semibold mt-2.5 ${
              result.readiness === 'Ready for Submission' ? 'text-[#3FA672]' : 'text-[#E4BD65]'
            }`}
          >
            {result.readiness}
          </p>
        </div>
      </div>

      {/* Side-by-Side 3-Document Comparison with Scanning Overlay */}
      <div className="relative">
        {scanning && (
          <motion.div
            initial={{ top: 0, opacity: 0.9 }}
            animate={{ top: '96%', opacity: 0.9 }}
            transition={{ duration: 0.72, ease: 'easeInOut' }}
            className="absolute left-0 right-0 h-1 bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent z-30 shadow-[0_0_16px_#D4AF37]"
          />
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* 1. PURCHASE ORDER */}
          <div className="paper-texture text-[#101318] rounded-[6px] border border-[#C6BDA6] p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[#D7D3C8] pb-3">
              <div>
                <p className="text-[10px] font-bold tracking-[0.16em] text-[#646970] uppercase">
                  Document 01
                </p>
                <h2 className="text-base font-bold text-[#101318]">Purchase Order</h2>
              </div>
              <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-[#101318]/10">
                {activeTx.poRef}
              </span>
            </div>

            <div className="space-y-3 text-xs">
              <label className="block space-y-1">
                <span className="text-[#5B5548] font-medium">Ordered Quantity</span>
                <input
                  type="number"
                  min={0}
                  value={activeTx.poQty}
                  onChange={(e) => {
                    const poQty = Math.max(0, Number(e.target.value) || 0);
                    onUpdateTx(activeTx.id, {
                      poQty,
                      poTotal: poQty * activeTx.poUnitPrice,
                    });
                  }}
                  className={`w-full bg-white rounded-[4px] px-3 py-2 font-mono border outline-none ${
                    mf.poQty ? 'border-[#C58A1D] ring-2 ring-[#D4AF37]/30' : 'border-[#C6BDA6]'
                  }`}
                />
              </label>

              <label className="block space-y-1">
                <span className="text-[#5B5548] font-medium">Unit Price (₹)</span>
                <input
                  type="number"
                  min={0}
                  value={activeTx.poUnitPrice}
                  onChange={(e) => {
                    const poUnitPrice = Math.max(0, Number(e.target.value) || 0);
                    onUpdateTx(activeTx.id, {
                      poUnitPrice,
                      poTotal: activeTx.poQty * poUnitPrice,
                    });
                  }}
                  className={`w-full bg-white rounded-[4px] px-3 py-2 font-mono border outline-none ${
                    mf.unitPrice ? 'border-[#C58A1D] ring-2 ring-[#D4AF37]/30' : 'border-[#C6BDA6]'
                  }`}
                />
              </label>

              <div className="flex items-center justify-between pt-2 border-t border-[#D7D3C8]">
                <span className="text-[#5B5548]">PO Total</span>
                <span className="font-mono font-bold text-sm">{formatINR(activeTx.poTotal)}</span>
              </div>

              {activeTx.poReconciledPendingQty > 0 && (
                <div className="bg-[#28734E]/10 border border-[#28734E]/30 rounded px-2.5 py-1.5 text-[11px] text-[#28734E]">
                  Reconciled {activeTx.poReconciledPendingQty} units as pending future delivery.
                </div>
              )}
            </div>
          </div>

          {/* 2. DELIVERY NOTE */}
          <div
            className={`paper-texture text-[#101318] rounded-[6px] border p-5 space-y-4 ${
              mf.deliveredQty || mf.deliveryAcceptance
                ? 'border-[#C58A1D] ring-1 ring-[#D4AF37]/40'
                : 'border-[#C6BDA6]'
            }`}
          >
            <div className="flex items-center justify-between border-b border-[#D7D3C8] pb-3">
              <div>
                <p className="text-[10px] font-bold tracking-[0.16em] text-[#646970] uppercase">
                  Document 02
                </p>
                <h2 className="text-base font-bold text-[#101318]">Delivery Note</h2>
              </div>
              <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-[#101318]/10">
                {activeTx.dnRef}
              </span>
            </div>

            <div className="space-y-3 text-xs">
              <label className="block space-y-1">
                <span className="text-[#5B5548] font-medium flex items-center justify-between">
                  Delivered Quantity
                  {mf.deliveredQty && (
                    <span className="text-[10px] font-bold text-[#97691D]">MISMATCH</span>
                  )}
                </span>
                <input
                  type="number"
                  min={0}
                  value={activeTx.deliveredQty}
                  onChange={(e) =>
                    onUpdateTx(activeTx.id, {
                      deliveredQty: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className={`w-full bg-white rounded-[4px] px-3 py-2 font-mono border outline-none ${
                    mf.deliveredQty
                      ? 'border-[#C58A1D] bg-[#FFF9EB] ring-2 ring-[#D4AF37]/35'
                      : 'border-[#C6BDA6]'
                  }`}
                />
              </label>

              <label className="block space-y-1">
                <span className="text-[#5B5548] font-medium flex items-center justify-between">
                  Delivery Acceptance
                  {mf.deliveryAcceptance && (
                    <span className="text-[10px] font-bold text-[#97691D]">MISSING</span>
                  )}
                </span>
                <select
                  value={activeTx.deliveryAcceptance}
                  onChange={(e) =>
                    onUpdateTx(activeTx.id, {
                      deliveryAcceptance: e.target.value as DeliveryAcceptanceStatus,
                    })
                  }
                  className={`w-full bg-white rounded-[4px] px-3 py-2 border outline-none ${
                    mf.deliveryAcceptance
                      ? 'border-[#C58A1D] bg-[#FFF9EB] ring-2 ring-[#D4AF37]/35'
                      : 'border-[#C6BDA6]'
                  }`}
                >
                  <option value="Pending">Pending</option>
                  <option value="Confirmed">Confirmed</option>
                </select>
              </label>

              <div className="flex items-center justify-between pt-2 border-t border-[#D7D3C8]">
                <span className="text-[#5B5548]">Delivered Value</span>
                <span className="font-mono font-bold text-sm">
                  {formatINR(activeTx.deliveredQty * activeTx.poUnitPrice)}
                </span>
              </div>
            </div>
          </div>

          {/* 3. INVOICE */}
          <div
            className={`paper-texture text-[#101318] rounded-[6px] border p-5 space-y-4 ${
              mf.billedQty || mf.invoiceAmount || mf.unitPrice
                ? 'border-[#C58A1D] ring-1 ring-[#D4AF37]/40'
                : 'border-[#C6BDA6]'
            }`}
          >
            <div className="flex items-center justify-between border-b border-[#D7D3C8] pb-3">
              <div>
                <p className="text-[10px] font-bold tracking-[0.16em] text-[#646970] uppercase">
                  Document 03
                </p>
                <h2 className="text-base font-bold text-[#101318]">Invoice</h2>
              </div>
              <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-[#101318]/10">
                {activeTx.invRef}
              </span>
            </div>

            <div className="space-y-3 text-xs">
              <label className="block space-y-1">
                <span className="text-[#5B5548] font-medium flex items-center justify-between">
                  Billed Quantity
                  {mf.billedQty && (
                    <span className="text-[10px] font-bold text-[#97691D]">MISMATCH</span>
                  )}
                </span>
                <input
                  type="number"
                  min={0}
                  value={activeTx.billedQty}
                  onChange={(e) => {
                    const billedQty = Math.max(0, Number(e.target.value) || 0);
                    onUpdateTx(activeTx.id, {
                      billedQty,
                      invoiceAmount: billedQty * activeTx.invUnitPrice,
                    });
                  }}
                  className={`w-full bg-white rounded-[4px] px-3 py-2 font-mono border outline-none ${
                    mf.billedQty
                      ? 'border-[#C58A1D] bg-[#FFF9EB] ring-2 ring-[#D4AF37]/35'
                      : 'border-[#C6BDA6]'
                  }`}
                />
              </label>

              <label className="block space-y-1">
                <span className="text-[#5B5548] font-medium">Invoice Amount (₹)</span>
                <input
                  type="number"
                  min={0}
                  value={activeTx.invoiceAmount}
                  onChange={(e) =>
                    onUpdateTx(activeTx.id, {
                      invoiceAmount: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className={`w-full bg-white rounded-[4px] px-3 py-2 font-mono border outline-none ${
                    mf.invoiceAmount
                      ? 'border-[#C58A1D] bg-[#FFF9EB] ring-2 ring-[#D4AF37]/35'
                      : 'border-[#C6BDA6]'
                  }`}
                />
              </label>

              <div className="flex items-center justify-between pt-2 border-t border-[#D7D3C8]">
                <span className="text-[#5B5548]">PO Ref on Invoice</span>
                <span className="font-mono font-semibold">{activeTx.invPoRef}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Findings Banner */}
      {result.issues.length > 0 ? (
        <div className="bg-[#24231F] border border-[#A17D36] rounded-[6px] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-[#D4AF37]">
              <AlertTriangle className="w-4 h-4" />
              <span className="text-xs font-bold tracking-[0.16em] uppercase">
                {result.issues.length} Verification{' '}
                {result.issues.length === 1 ? 'Issue' : 'Issues'} Detected
              </span>
            </div>
            <ul className="space-y-1 text-xs text-[#E5E3DC]">
              {result.issues.map((iss) => (
                <li key={iss.id}>
                  <strong>{iss.issueType}:</strong> Expected {iss.expectedValue}, found{' '}
                  {iss.actualValue}
                  {iss.financialImpact > 0 ? ` (${formatINR(iss.financialImpact)} impact)` : ''}.
                </li>
              ))}
            </ul>
          </div>

          <button
            onClick={() => onNavigate('discrepancies')}
            className="gold-gradient text-[#101318] font-semibold text-xs px-5 py-2.5 rounded-[4px] inline-flex items-center gap-2 shrink-0 cursor-pointer"
          >
            Resolve in Discrepancy Center
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <div className="bg-[#16261E] border border-[#3FA672]/50 rounded-[6px] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-5 h-5 text-[#3FA672] shrink-0" />
            <div>
              <p className="text-sm font-semibold text-[#F5F2E9]">
                All Verification Checks Passed — Ready for Submission
              </p>
              <p className="text-xs text-[#B7E4CC]">
                Quantities, unit prices, invoice total, and delivery acceptance are aligned.
              </p>
            </div>
          </div>
          <button
            onClick={() => onNavigate('readiness')}
            className="gold-gradient text-[#101318] font-semibold text-xs px-5 py-2.5 rounded-[4px] inline-flex items-center gap-2 shrink-0 cursor-pointer"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            View Payment Readiness
          </button>
        </div>
      )}
    </div>
  );
}
