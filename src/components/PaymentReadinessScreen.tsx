import { motion } from 'framer-motion';
import { CheckCircle2, XCircle, Info, ArrowRight, ShieldCheck } from 'lucide-react';
import type { NavSection, ReadinessStatus, TransactionRecord } from '../types/receivra';
import { formatINR, verifyTransaction } from '../utils/verificationEngine';

interface PaymentReadinessScreenProps {
  transactions: TransactionRecord[];
  activeTx: TransactionRecord;
  onSelectTx: (id: string) => void;
  onNavigate: (section: NavSection) => void;
}

const STATUS_META: {
  status: ReadinessStatus;
  badgeClass: string;
}[] = [
  { status: 'Ready for Submission', badgeClass: 'text-[#3FA672] border-[#3FA672]/40 bg-[#3FA672]/10' },
  { status: 'Review Required', badgeClass: 'text-[#D4AF37] border-[#D4AF37]/40 bg-[#D4AF37]/10' },
  { status: 'Awaiting Acceptance', badgeClass: 'text-[#C5A572] border-[#C5A572]/40 bg-[#C5A572]/10' },
  { status: 'Missing Documents', badgeClass: 'text-[#E07A7A] border-[#E07A7A]/40 bg-[#E07A7A]/10' },
];

export function PaymentReadinessScreen({
  transactions,
  activeTx,
  onSelectTx,
  onNavigate,
}: PaymentReadinessScreenProps) {
  const enriched = transactions.map((tx) => ({ tx, result: verifyTransaction(tx) }));
  const activeResult = verifyTransaction(activeTx);

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#F5F2E9] tracking-tight">
            Payment Readiness
          </h1>
          <p className="text-xs sm:text-sm text-[#9FA4AC] mt-1">
            6-point rule checklist determining whether an invoice is ready for buyer submission.
          </p>
        </div>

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
      </div>

      {/* 4 Status Buckets */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {STATUS_META.map(({ status, badgeClass }) => {
          const matching = enriched.filter((e) => e.result.readiness === status);
          const total = matching.reduce((s, e) => s + e.tx.invoiceAmount, 0);
          return (
            <div key={status} className="bg-[#191D23] border border-white/10 rounded-[6px] p-4 space-y-2">
              <span className={`inline-flex px-2 py-0.5 rounded border text-[10px] font-semibold ${badgeClass}`}>
                {status}
              </span>
              <div className="flex items-baseline justify-between pt-1">
                <span className="text-2xl font-semibold font-mono text-[#F5F2E9]">
                  {matching.length}
                </span>
                <span className="text-xs font-mono text-[#9FA4AC]">{formatINR(total)}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Active Transaction Checklist + Success State */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 paper-texture text-[#101318] rounded-[6px] border border-[#C6BDA6] p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-[#D7D3C8] pb-4">
            <div>
              <p className="text-[11px] font-bold tracking-wider uppercase text-[#646970]">
                Verification Checklist · {activeTx.invRef}
              </p>
              <h2 className="text-xl font-bold text-[#101318] mt-0.5">
                {activeResult.readiness}
              </h2>
            </div>
            <div className="text-right">
              <span className="font-mono text-2xl font-bold text-[#101318]">
                {activeResult.readinessPercent}%
              </span>
              <p className="text-[10px] text-[#646970]">Rule score</p>
            </div>
          </div>

          <div className="space-y-3">
            {activeResult.checklist.map((item) => (
              <div
                key={item.key}
                className="bg-white/85 border border-[#D7D3C8] rounded-[4px] p-3.5 flex items-start justify-between gap-3"
              >
                <div className="flex items-start gap-3">
                  {item.passed ? (
                    <CheckCircle2 className="w-4 h-4 text-[#28734E] shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-4 h-4 text-[#97691D] shrink-0 mt-0.5" />
                  )}
                  <div>
                    <p className="text-xs font-semibold text-[#101318]">{item.label}</p>
                    <p className="text-[11px] text-[#5B5548] mt-0.5">{item.detail}</p>
                  </div>
                </div>
                <span
                  className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded shrink-0 ${
                    item.passed ? 'bg-[#28734E]/15 text-[#28734E]' : 'bg-[#97691D]/15 text-[#97691D]'
                  }`}
                >
                  {item.passed ? 'Pass' : 'Action'}
                </span>
              </div>
            ))}
          </div>

          {/* Transparent Formula Explanation */}
          <div className="bg-[#EFEAE0] border border-[#D7D3C8] rounded-[4px] p-3.5 flex items-start gap-2.5 text-[11px] text-[#42474E]">
            <Info className="w-4 h-4 text-[#8E6B23] shrink-0 mt-0.5" />
            <p>
              <strong>How Readiness % is Calculated:</strong> Computed strictly as{' '}
              <code className="font-mono">(Passed Rules / 6 Total Rules) × 100</code> across
              completeness, quantity, price, amount, delivery acceptance, and open discrepancies.
              This is a deterministic documentation score, not a prediction of payment probability.
            </p>
          </div>
        </div>

        {/* Right Status / Success Animation Card */}
        <div className="lg:col-span-5 space-y-5">
          {activeResult.readiness === 'Ready for Submission' ? (
            <motion.div
              key={`ready-${activeTx.id}`}
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.45, ease: 'easeOut' }}
              className="bg-[#16261E] border border-[#3FA672]/60 rounded-[6px] p-6 space-y-4 shadow-xl"
            >
              <motion.div
                initial={{ scale: 0.6 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 260, damping: 16 }}
                className="w-12 h-12 rounded-full bg-[#3FA672]/20 border border-[#3FA672] flex items-center justify-center text-[#3FA672]"
              >
                <ShieldCheck className="w-6 h-6" />
              </motion.div>
              <div>
                <p className="text-[11px] font-bold tracking-[0.16em] uppercase text-[#3FA672]">
                  Verification Complete
                </p>
                <h3 className="text-xl font-semibold text-[#F5F2E9] mt-1">
                  {activeTx.invRef} is Ready for Submission
                </h3>
                <p className="text-xs text-[#C7E9D6] mt-2 leading-relaxed">
                  All 6 rule checks passed for {formatINR(activeTx.invoiceAmount)} ({activeTx.billedQty}{' '}
                  units delivered &amp; accepted). Export the audit-ready pack from Evidence Vault.
                </p>
              </div>
              <button
                onClick={() => onNavigate('evidence')}
                className="w-full gold-gradient text-[#101318] font-semibold text-xs py-2.5 rounded-[4px] inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                Open Evidence Vault &amp; Export
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          ) : (
            <div className="bg-[#191D23] border border-[#A17D36]/50 rounded-[6px] p-6 space-y-4">
              <p className="text-[11px] font-bold tracking-[0.16em] uppercase text-[#D4AF37]">
                Action Required
              </p>
              <h3 className="text-lg font-semibold text-[#F5F2E9]">
                {activeResult.issues.length}{' '}
                {activeResult.issues.length === 1 ? 'check' : 'checks'} preventing submission
              </h3>
              <p className="text-xs text-[#B4B6B9] leading-relaxed">
                Resolve the remaining items in Discrepancy Center or Document Center to transition{' '}
                <strong className="text-[#F5F2E9]">{activeTx.invRef}</strong> to{' '}
                <strong className="text-[#3FA672]">Ready for Submission</strong>.
              </p>
              <div className="flex flex-col gap-2 pt-2">
                <button
                  onClick={() => onNavigate('discrepancies')}
                  className="w-full gold-gradient text-[#101318] font-semibold text-xs py-2.5 rounded-[4px] cursor-pointer"
                >
                  Resolve in Discrepancy Center
                </button>
                <button
                  onClick={() => onNavigate('documents')}
                  className="w-full border border-white/15 text-[#F5F2E9] hover:border-white/30 text-xs font-medium py-2.5 rounded-[4px] cursor-pointer"
                >
                  Check Document Center
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
