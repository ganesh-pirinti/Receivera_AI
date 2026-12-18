import { useState } from 'react';
import { X } from 'lucide-react';
import type { DeliveryAcceptanceStatus, TransactionRecord } from '../types/receivra';

interface NewTransactionModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (tx: TransactionRecord) => void;
  nextIndex: number;
}

export function NewTransactionModal({
  open,
  onClose,
  onCreate,
  nextIndex,
}: NewTransactionModalProps) {
  const numStr = String(nextIndex).padStart(3, '0');
  const [buyerName, setBuyerName] = useState('Chennai Precision Motors Pvt. Ltd.');
  const [supplierName, setSupplierName] = useState('Sri Balaji Precision Works');
  const [poQty, setPoQty] = useState(100);
  const [unitPrice, setUnitPrice] = useState(500);
  const [deliveredQty, setDeliveredQty] = useState(98);
  const [billedQty, setBilledQty] = useState(100);
  const [deliveryAcceptance, setDeliveryAcceptance] = useState<DeliveryAcceptanceStatus>('Pending');

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nowLabel = new Date().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    const newTx: TransactionRecord = {
      id: `txn-${Date.now()}`,
      buyerName: buyerName.trim() || 'Sample Buyer Pvt. Ltd.',
      supplierName: supplierName.trim() || 'Sample Supplier',
      createdAt: nowLabel,
      dueDate: '15 Jan 2027',
      hasPo: true,
      poRef: `PO-2026-${numStr}`,
      poQty,
      poUnitPrice: unitPrice,
      poTotal: poQty * unitPrice,
      poReconciledPendingQty: 0,
      hasDeliveryNote: true,
      dnRef: `DN-2026-${numStr}`,
      deliveredQty,
      deliveryAcceptance,
      hasInvoice: true,
      invRef: `INV-2026-${numStr}`,
      billedQty,
      invUnitPrice: unitPrice,
      invoiceAmount: billedQty * unitPrice,
      invPoRef: `PO-2026-${numStr}`,
      invSupplierName: supplierName.trim() || 'Sample Supplier',
      originalValues: {
        poQty,
        deliveredQty,
        billedQty,
        invoiceAmount: billedQty * unitPrice,
        deliveryAcceptance,
      },
      reviewNotes: '',
      clarificationDraft: '',
      draftApproved: false,
      hasBeenVerified: false,
      lastVerifiedAt: null,
      documents: [],
    };

    onCreate(newTx);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#191D23] border border-[#C5A572]/40 rounded-[6px] w-full max-w-lg shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-[#F5F2E9]">Create New Transaction</h2>
            <p className="text-xs text-[#9FA4AC]">
              Creates PO-2026-{numStr}, DN-2026-{numStr}, and INV-2026-{numStr}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-[#9FA4AC] hover:text-[#F5F2E9] p-1 cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="text-[#B4B6B9]">Buyer Name</span>
              <input
                type="text"
                required
                value={buyerName}
                onChange={(e) => setBuyerName(e.target.value)}
                className="w-full bg-[#101318] border border-white/15 focus:border-[#D4AF37] rounded-[4px] px-3 py-2 text-[#F5F2E9] outline-none"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[#B4B6B9]">Supplier Name</span>
              <input
                type="text"
                required
                value={supplierName}
                onChange={(e) => setSupplierName(e.target.value)}
                className="w-full bg-[#101318] border border-white/15 focus:border-[#D4AF37] rounded-[4px] px-3 py-2 text-[#F5F2E9] outline-none"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <label className="space-y-1">
              <span className="text-[#B4B6B9]">PO Qty</span>
              <input
                type="number"
                min={1}
                value={poQty}
                onChange={(e) => setPoQty(Number(e.target.value) || 0)}
                className="w-full bg-[#101318] border border-white/15 focus:border-[#D4AF37] rounded-[4px] px-3 py-2 text-[#F5F2E9] font-mono outline-none"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[#B4B6B9]">Unit Price (₹)</span>
              <input
                type="number"
                min={1}
                value={unitPrice}
                onChange={(e) => setUnitPrice(Number(e.target.value) || 0)}
                className="w-full bg-[#101318] border border-white/15 focus:border-[#D4AF37] rounded-[4px] px-3 py-2 text-[#F5F2E9] font-mono outline-none"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[#B4B6B9]">Delivered Qty</span>
              <input
                type="number"
                min={0}
                value={deliveredQty}
                onChange={(e) => setDeliveredQty(Number(e.target.value) || 0)}
                className="w-full bg-[#101318] border border-white/15 focus:border-[#D4AF37] rounded-[4px] px-3 py-2 text-[#F5F2E9] font-mono outline-none"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[#B4B6B9]">Billed Qty</span>
              <input
                type="number"
                min={0}
                value={billedQty}
                onChange={(e) => setBilledQty(Number(e.target.value) || 0)}
                className="w-full bg-[#101318] border border-white/15 focus:border-[#D4AF37] rounded-[4px] px-3 py-2 text-[#F5F2E9] font-mono outline-none"
              />
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-[#B4B6B9]">Delivery Acceptance</span>
            <select
              value={deliveryAcceptance}
              onChange={(e) => setDeliveryAcceptance(e.target.value as DeliveryAcceptanceStatus)}
              className="w-full bg-[#101318] border border-white/15 focus:border-[#D4AF37] rounded-[4px] px-3 py-2 text-[#F5F2E9] outline-none"
            >
              <option value="Pending">Pending</option>
              <option value="Confirmed">Confirmed</option>
            </select>
          </label>

          <div className="pt-3 flex items-center justify-end gap-3 border-t border-white/10">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-[4px] border border-white/15 text-[#B4B6B9] hover:text-[#F5F2E9] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="gold-gradient text-[#101318] font-semibold px-5 py-2 rounded-[4px] hover:brightness-105 cursor-pointer"
            >
              Create &amp; Open Verification
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
