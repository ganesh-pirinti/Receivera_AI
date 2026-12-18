import { ChevronLeft, ChevronRight, Play, RotateCcw, X } from 'lucide-react';
import type { NavSection } from '../types/receivra';

interface GuidedDemoStep {
  step: number;
  title: string;
  instruction: string;
  targetSection: NavSection;
  actionLabel?: string;
}

export const GUIDED_DEMO_STEPS: GuidedDemoStep[] = [
  {
    step: 1,
    title: 'Load Sample Transaction',
    instruction:
      'Start by loading the primary sample transaction (PO-2026-001, DN-2026-001, INV-2026-001) in Document Center.',
    targetSection: 'documents',
    actionLabel: 'Load Sample & Focus INV-2026-001',
  },
  {
    step: 2,
    title: 'Review PO, Delivery Note & Invoice',
    instruction:
      'Inspect the 3 documents side by side: PO orders 100 units (₹50,000), Delivery Note records 98 units (Pending), and Invoice bills 100 units.',
    targetSection: 'verification',
  },
  {
    step: 3,
    title: 'Run Document Verification',
    instruction:
      'Click "Run Verification" (or use the quick action below) to execute the rule-based 3-way check.',
    targetSection: 'verification',
    actionLabel: 'Run Verification Now',
  },
  {
    step: 4,
    title: 'Discover Mismatch & Missing Acceptance',
    instruction:
      'Review the flagged issues: 2-unit quantity mismatch (₹1,000 potential overbilling) and missing delivery acceptance.',
    targetSection: 'discrepancies',
  },
  {
    step: 5,
    title: 'Generate Clarification Draft',
    instruction:
      'Generate a source-grounded clarification draft from the detected discrepancies for human review.',
    targetSection: 'discrepancies',
    actionLabel: 'Generate Clarification Draft',
  },
  {
    step: 6,
    title: 'Correct Invoice to 98 Units & ₹49,000',
    instruction:
      'Update INV-2026-001 to reflect the 98 delivered units and ₹49,000 billed amount.',
    targetSection: 'discrepancies',
    actionLabel: 'Apply Correction (98 units / ₹49,000)',
  },
  {
    step: 7,
    title: 'Confirm Delivery Acceptance',
    instruction:
      'Record buyer delivery acceptance confirmation on DN-2026-001.',
    targetSection: 'discrepancies',
    actionLabel: 'Confirm Delivery Acceptance',
  },
  {
    step: 8,
    title: 'Reconcile Remaining PO Quantity',
    instruction:
      'Reconcile the remaining 2 units on PO-2026-001 as pending future delivery.',
    targetSection: 'discrepancies',
    actionLabel: 'Reconcile 2 Units Pending',
  },
  {
    step: 9,
    title: 'Run Verification Again',
    instruction:
      'Re-run verification to confirm all 6 rules now pass with zero open discrepancies.',
    targetSection: 'verification',
    actionLabel: 'Re-Run Verification',
  },
  {
    step: 10,
    title: 'View Updated Payment Readiness',
    instruction:
      'Inspect the 6-point Payment Readiness checklist — INV-2026-001 is now "Ready for Submission" (100%).',
    targetSection: 'readiness',
  },
  {
    step: 11,
    title: 'Download Evidence Report',
    instruction:
      'Open Evidence Vault to download the prototype-generated PDF Evidence Report or CSV audit record.',
    targetSection: 'evidence',
    actionLabel: 'Download PDF Evidence Report',
  },
];

interface GuidedDemoOverlayProps {
  active: boolean;
  stepIndex: number;
  onStepChange: (nextIndex: number) => void;
  onExecuteStepAction: (stepNumber: number) => void;
  onClose: () => void;
  onRestart: () => void;
}

export function GuidedDemoOverlay({
  active,
  stepIndex,
  onStepChange,
  onExecuteStepAction,
  onClose,
  onRestart,
}: GuidedDemoOverlayProps) {
  if (!active) return null;

  const current = GUIDED_DEMO_STEPS[stepIndex] || GUIDED_DEMO_STEPS[0];
  const progress = Math.round(((stepIndex + 1) / GUIDED_DEMO_STEPS.length) * 100);

  return (
    <div className="fixed bottom-4 right-4 z-50 w-[calc(100vw-2rem)] max-w-md bg-[#191D23] border border-[#D4AF37]/70 rounded-[6px] shadow-2xl shadow-black/80 overflow-hidden">
      {/* Progress Bar */}
      <div className="h-1 bg-[#101318]">
        <div
          className="h-full gold-gradient transition-all duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-bold tracking-[0.18em] uppercase text-[#D4AF37]">
            Guided Demo · Step {current.step} of {GUIDED_DEMO_STEPS.length}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              onClick={onRestart}
              className="p-1 text-[#9FA4AC] hover:text-[#F5F2E9] cursor-pointer"
              title="Restart walkthrough"
              aria-label="Restart walkthrough"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={onClose}
              className="p-1 text-[#9FA4AC] hover:text-[#F5F2E9] cursor-pointer"
              title="Skip walkthrough"
              aria-label="Skip walkthrough"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-[#F5F2E9]">{current.title}</h3>
          <p className="text-xs text-[#B4B6B9] mt-1 leading-relaxed">{current.instruction}</p>
        </div>

        {current.actionLabel && (
          <button
            onClick={() => onExecuteStepAction(current.step)}
            className="w-full gold-gradient text-[#101318] font-semibold text-xs py-2 rounded-[4px] inline-flex items-center justify-center gap-1.5 hover:brightness-105 cursor-pointer"
          >
            <Play className="w-3 h-3 fill-current" />
            {current.actionLabel}
          </button>
        )}

        <div className="flex items-center justify-between pt-2 border-t border-white/10 text-xs">
          <button
            onClick={onClose}
            className="text-[#8E939B] hover:text-[#F5F2E9] cursor-pointer"
          >
            Skip
          </button>

          <div className="flex items-center gap-2">
            <button
              disabled={stepIndex === 0}
              onClick={() => onStepChange(Math.max(0, stepIndex - 1))}
              className="px-2.5 py-1 rounded border border-white/15 text-[#B4B6B9] hover:text-[#F5F2E9] disabled:opacity-35 inline-flex items-center gap-1 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Back
            </button>
            {stepIndex < GUIDED_DEMO_STEPS.length - 1 ? (
              <button
                onClick={() => onStepChange(stepIndex + 1)}
                className="px-3 py-1 rounded bg-[#20252B] border border-[#D4AF37]/50 text-[#E9D6A0] hover:bg-[#3B3424] inline-flex items-center gap-1 cursor-pointer"
              >
                Next
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                onClick={onClose}
                className="px-3 py-1 rounded gold-gradient text-[#101318] font-semibold cursor-pointer"
              >
                Finish
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
