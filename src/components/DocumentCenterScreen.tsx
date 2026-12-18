import { useRef, useState } from 'react';
import {
  UploadCloud,
  FileText,
  FileSpreadsheet,
  Trash2,
  CheckCircle2,
  Plus,
  Sparkles,
  Eye,
  Info,
  X,
} from 'lucide-react';
import type {
  DocumentAttachment,
  DocumentRole,
  NavSection,
  TransactionRecord,
} from '../types/receivra';
import { formatINR, parseCsvRecord } from '../utils/verificationEngine';

interface DocumentCenterScreenProps {
  transactions: TransactionRecord[];
  activeTx: TransactionRecord;
  onSelectTx: (id: string) => void;
  onUpdateTx: (id: string, patch: Partial<TransactionRecord>, logMsg?: string) => void;
  onLoadSampleSet: () => void;
  onOpenNewTransaction: () => void;
  onNavigate: (section: NavSection) => void;
}

export function DocumentCenterScreen({
  transactions,
  activeTx,
  onSelectTx,
  onUpdateTx,
  onLoadSampleSet,
  onOpenNewTransaction,
  onNavigate,
}: DocumentCenterScreenProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [selectedRole, setSelectedRole] = useState<DocumentRole>('Invoice');
  const [dragOver, setDragOver] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<DocumentAttachment | null>(null);

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;

    const newDocs: DocumentAttachment[] = [];
    let csvPatch: Partial<TransactionRecord> = {};

    for (const file of Array.from(fileList)) {
      const ext = file.name.split('.').pop()?.toLowerCase();
      const fileType: DocumentAttachment['fileType'] =
        ext === 'pdf' ? 'PDF' : ext === 'csv' ? 'CSV' : 'PDF';

      let previewLines: string[] | undefined;
      let objectUrl: string | undefined;

      if (fileType === 'CSV') {
        const text = await file.text();
        previewLines = text.split(/\r?\n/).slice(0, 5).filter(Boolean);
        const parsed = parseCsvRecord(text);
        if (parsed) {
          csvPatch = { ...csvPatch, ...parsed };
        }
      } else {
        objectUrl = URL.createObjectURL(file);
        previewLines = [
          `Local PDF: ${file.name}`,
          `Size: ${(file.size / 1024).toFixed(1)} KB`,
          'Confirm extracted fields manually below before running verification.',
        ];
      }

      newDocs.push({
        id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role: selectedRole,
        name: file.name,
        fileType,
        sizeBytes: file.size,
        uploadedAt: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
        confirmedManualFields: fileType === 'CSV',
        previewLines,
        objectUrl,
      });
    }

    const roleFlagPatch: Partial<TransactionRecord> = {};
    if (selectedRole === 'PO') roleFlagPatch.hasPo = true;
    if (selectedRole === 'DeliveryNote') roleFlagPatch.hasDeliveryNote = true;
    if (selectedRole === 'Invoice') roleFlagPatch.hasInvoice = true;

    onUpdateTx(
      activeTx.id,
      {
        ...csvPatch,
        ...roleFlagPatch,
        hasBeenVerified: false,
        documents: [...newDocs, ...activeTx.documents],
      },
      `Uploaded ${newDocs.map((d) => d.name).join(', ')} (${selectedRole}) to ${activeTx.invRef}`
    );
  };

  const handleRemoveDoc = (doc: DocumentAttachment) => {
    const remaining = activeTx.documents.filter((d) => d.id !== doc.id);
    const patch: Partial<TransactionRecord> = {
      documents: remaining,
      hasBeenVerified: false,
    };
    if (doc.role === 'PO' && !remaining.some((d) => d.role === 'PO')) patch.hasPo = false;
    if (doc.role === 'DeliveryNote' && !remaining.some((d) => d.role === 'DeliveryNote')) {
      patch.hasDeliveryNote = false;
    }
    if (doc.role === 'Invoice' && !remaining.some((d) => d.role === 'Invoice')) {
      patch.hasInvoice = false;
    }
    onUpdateTx(activeTx.id, patch, `Removed ${doc.name} from ${activeTx.invRef}`);
  };

  const handleConfirmManualDoc = (docId: string) => {
    onUpdateTx(
      activeTx.id,
      {
        documents: activeTx.documents.map((d) =>
          d.id === docId ? { ...d, confirmedManualFields: true } : d
        ),
      },
      `Confirmed manual fields for PDF document in ${activeTx.invRef}`
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#F5F2E9] tracking-tight">Document Center</h1>
          <p className="text-xs sm:text-sm text-[#9FA4AC] mt-1">
            Attach Purchase Orders, Delivery Notes, and Invoices, preview PDFs locally, or import
            structured CSVs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={onLoadSampleSet}
            className="border border-[#D4AF37]/50 text-[#E9D6A0] hover:bg-[#D4AF37]/10 text-xs font-medium px-3.5 py-2 rounded-[4px] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Load Sample Set
          </button>
          <button
            onClick={onOpenNewTransaction}
            className="gold-gradient text-[#101318] font-semibold text-xs px-4 py-2 rounded-[4px] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            New Transaction
          </button>
        </div>
      </div>

      {/* Transaction Selector & Status */}
      <div className="bg-[#191D23] border border-white/10 rounded-[6px] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <label className="text-xs text-[#9FA4AC]">Active Transaction:</label>
          <select
            value={activeTx.id}
            onChange={(e) => onSelectTx(e.target.value)}
            className="bg-[#101318] border border-white/15 focus:border-[#D4AF37] rounded-[4px] px-3 py-1.5 text-xs text-[#F5F2E9] font-mono outline-none"
          >
            {transactions.map((t) => (
              <option key={t.id} value={t.id}>
                {t.invRef} — {t.buyerName} ({formatINR(t.invoiceAmount)})
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <span
            className={`px-2 py-0.5 rounded font-medium ${
              activeTx.hasBeenVerified
                ? 'bg-[#28734E]/20 text-[#3FA672]'
                : 'bg-[#D4AF37]/15 text-[#E4BD65]'
            }`}
          >
            {activeTx.hasBeenVerified
              ? `Verified: ${activeTx.lastVerifiedAt}`
              : 'Not yet verified after latest change'}
          </span>
          <button
            onClick={() => onNavigate('verification')}
            className="text-[#D4AF37] hover:underline font-semibold cursor-pointer"
          >
            Go to AI Verification →
          </button>
        </div>
      </div>

      {/* Transparency Note */}
      <div className="bg-[#24231F] border border-[#A17D36]/50 rounded-[6px] px-4 py-3 flex items-start gap-3 text-xs text-[#E5E3DC]">
        <Info className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
        <p>
          All uploaded files remain locally in your browser. CSVs with standard headers are parsed
          automatically; PDFs can be previewed locally and confirmed via manual field entry.
          Uploading a file marks the transaction as unverified until you click{' '}
          <strong>Run Verification</strong>.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Upload & Document Cards */}
        <div className="lg:col-span-7 space-y-5">
          <div className="bg-[#191D23] border border-white/10 rounded-[6px] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#C5A572]">
                Select Document Type
              </span>
              <div className="flex items-center gap-2">
                {(['PO', 'DeliveryNote', 'Invoice'] as const).map((role) => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => setSelectedRole(role)}
                    className={`px-3 py-1.5 rounded-[4px] text-xs font-medium cursor-pointer ${
                      selectedRole === role
                        ? 'bg-[#3B3424] text-[#E4C578] border border-[#D4AF37]/50'
                        : 'bg-[#101318] text-[#B4B6B9] border border-white/10'
                    }`}
                  >
                    {role === 'PO' ? 'Purchase Order' : role === 'DeliveryNote' ? 'Delivery Note' : 'Invoice'}
                  </button>
                ))}
              </div>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                void handleFiles(e.dataTransfer.files);
              }}
              onClick={() => inputRef.current?.click()}
              className={`border-2 border-dashed rounded-[6px] p-7 text-center cursor-pointer transition-colors ${
                dragOver
                  ? 'border-[#D4AF37] bg-[#D4AF37]/10'
                  : 'border-white/15 hover:border-[#C5A572] bg-[#101318]/60'
              }`}
            >
              <input
                ref={inputRef}
                type="file"
                accept=".pdf,.csv"
                multiple
                className="hidden"
                onChange={(e) => void handleFiles(e.target.files)}
              />
              <UploadCloud className="w-8 h-8 text-[#D4AF37] mx-auto mb-2.5" />
              <p className="text-sm font-medium text-[#F5F2E9]">
                Drop PDF or CSV here, or click to select
              </p>
              <p className="text-xs text-[#8E939B] mt-1">
                Attaching as{' '}
                <strong className="text-[#D4AF37]">
                  {selectedRole === 'PO'
                    ? 'Purchase Order'
                    : selectedRole === 'DeliveryNote'
                      ? 'Delivery Note'
                      : 'Invoice'}
                </strong>
              </p>
            </div>
          </div>

          {/* Attached Documents List */}
          <div className="paper-texture text-[#101318] rounded-[6px] border border-[#D7D3C8] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold">
                Attached Documents ({activeTx.documents.length})
              </h2>
              <span className="text-[11px] text-[#646970]">
                PO: {activeTx.hasPo ? '✓' : 'Missing'} · DN: {activeTx.hasDeliveryNote ? '✓' : 'Missing'} · INV:{' '}
                {activeTx.hasInvoice ? '✓' : 'Missing'}
              </span>
            </div>

            {activeTx.documents.length === 0 ? (
              <p className="text-xs text-[#646970] py-4">
                No individual file previews attached to this record yet. Upload PDF/CSV files above
                or edit structured fields on the right.
              </p>
            ) : (
              <div className="space-y-3">
                {activeTx.documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="bg-white/85 border border-[#D7D3C8] rounded-[4px] p-3.5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        {doc.fileType === 'CSV' ? (
                          <FileSpreadsheet className="w-4 h-4 text-[#28734E] shrink-0" />
                        ) : (
                          <FileText className="w-4 h-4 text-[#97691D] shrink-0" />
                        )}
                        <span className="text-xs font-semibold truncate">{doc.name}</span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#EFEAE0] text-[#5B5548]">
                          {doc.role}
                        </span>
                        <button
                          onClick={() => setPreviewDoc(doc)}
                          className="p-1 text-[#42474E] hover:text-[#101318] cursor-pointer"
                          title="Preview document"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleRemoveDoc(doc)}
                          className="p-1 text-[#8E3A3A] hover:text-[#A63A3A] cursor-pointer"
                          title="Remove document"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {doc.fileType === 'PDF' && !doc.confirmedManualFields && (
                      <div className="flex items-center justify-between bg-[#97691D]/10 border border-[#97691D]/30 rounded px-2.5 py-1.5 text-[11px]">
                        <span className="text-[#7A5314]">
                          PDF uploaded — confirm extracted fields manually
                        </span>
                        <button
                          onClick={() => handleConfirmManualDoc(doc.id)}
                          className="font-semibold text-[#101318] underline cursor-pointer"
                        >
                          Confirm Fields
                        </button>
                      </div>
                    )}
                    {doc.confirmedManualFields && (
                      <div className="text-[11px] text-[#28734E] flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        Fields confirmed in workspace
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Manual Field Entry & Completeness Toggles */}
        <div className="lg:col-span-5 bg-[#191D23] border border-white/10 rounded-[6px] p-5 space-y-4 self-start">
          <h2 className="text-sm font-semibold text-[#F5F2E9]">
            Document Fields &amp; Completeness
          </h2>

          <div className="grid grid-cols-3 gap-2 text-xs">
            {[
              { label: 'Has PO', key: 'hasPo' as const, val: activeTx.hasPo },
              { label: 'Has DN', key: 'hasDeliveryNote' as const, val: activeTx.hasDeliveryNote },
              { label: 'Has Invoice', key: 'hasInvoice' as const, val: activeTx.hasInvoice },
            ].map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() =>
                  onUpdateTx(
                    activeTx.id,
                    { [item.key]: !item.val, hasBeenVerified: false },
                    `Toggled ${item.label} for ${activeTx.invRef}`
                  )
                }
                className={`py-2 px-2 rounded-[4px] border text-center font-medium cursor-pointer ${
                  item.val
                    ? 'bg-[#28734E]/20 border-[#3FA672]/50 text-[#3FA672]'
                    : 'bg-[#101318] border-white/15 text-[#9FA4AC]'
                }`}
              >
                {item.label}: {item.val ? 'Yes' : 'No'}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <label className="space-y-1">
              <span className="text-[#9FA4AC]">PO Quantity</span>
              <input
                type="number"
                min={0}
                value={activeTx.poQty}
                onChange={(e) => {
                  const poQty = Math.max(0, Number(e.target.value) || 0);
                  onUpdateTx(activeTx.id, {
                    poQty,
                    poTotal: poQty * activeTx.poUnitPrice,
                    hasBeenVerified: false,
                  });
                }}
                className="w-full bg-[#101318] border border-white/15 focus:border-[#D4AF37] rounded-[4px] px-3 py-2 font-mono text-[#F5F2E9] outline-none"
              />
            </label>

            <label className="space-y-1">
              <span className="text-[#9FA4AC]">Unit Price (₹)</span>
              <input
                type="number"
                min={0}
                value={activeTx.poUnitPrice}
                onChange={(e) => {
                  const price = Math.max(0, Number(e.target.value) || 0);
                  onUpdateTx(activeTx.id, {
                    poUnitPrice: price,
                    poTotal: activeTx.poQty * price,
                    invUnitPrice: price,
                    hasBeenVerified: false,
                  });
                }}
                className="w-full bg-[#101318] border border-white/15 focus:border-[#D4AF37] rounded-[4px] px-3 py-2 font-mono text-[#F5F2E9] outline-none"
              />
            </label>

            <label className="space-y-1">
              <span className="text-[#9FA4AC]">Delivered Qty</span>
              <input
                type="number"
                min={0}
                value={activeTx.deliveredQty}
                onChange={(e) =>
                  onUpdateTx(activeTx.id, {
                    deliveredQty: Math.max(0, Number(e.target.value) || 0),
                    hasBeenVerified: false,
                  })
                }
                className="w-full bg-[#101318] border border-white/15 focus:border-[#D4AF37] rounded-[4px] px-3 py-2 font-mono text-[#F5F2E9] outline-none"
              />
            </label>

            <label className="space-y-1">
              <span className="text-[#9FA4AC]">Billed Qty</span>
              <input
                type="number"
                min={0}
                value={activeTx.billedQty}
                onChange={(e) => {
                  const billedQty = Math.max(0, Number(e.target.value) || 0);
                  onUpdateTx(activeTx.id, {
                    billedQty,
                    invoiceAmount: billedQty * activeTx.invUnitPrice,
                    hasBeenVerified: false,
                  });
                }}
                className="w-full bg-[#101318] border border-white/15 focus:border-[#D4AF37] rounded-[4px] px-3 py-2 font-mono text-[#F5F2E9] outline-none"
              />
            </label>
          </div>

          <button
            onClick={() => onNavigate('verification')}
            className="w-full gold-gradient text-[#101318] font-semibold text-xs py-2.5 rounded-[4px] hover:brightness-105 cursor-pointer"
          >
            Proceed to Run Verification
          </button>
        </div>
      </div>

      {/* Local PDF / CSV Preview Modal */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#191D23] border border-[#C5A572]/40 rounded-[6px] w-full max-w-2xl overflow-hidden shadow-2xl">
            <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-[#F5F2E9]">{previewDoc.name}</p>
                <p className="text-[11px] text-[#9FA4AC]">
                  {previewDoc.role} · {previewDoc.fileType}
                </p>
              </div>
              <button
                onClick={() => setPreviewDoc(null)}
                className="text-[#9FA4AC] hover:text-[#F5F2E9] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 max-h-[70vh] overflow-auto">
              {previewDoc.objectUrl && previewDoc.fileType === 'PDF' ? (
                <iframe
                  src={previewDoc.objectUrl}
                  title={previewDoc.name}
                  className="w-full h-[55vh] rounded bg-white"
                />
              ) : (
                <pre className="bg-[#101318] border border-white/10 rounded p-4 text-xs font-mono text-[#E5E3DC] whitespace-pre-wrap">
                  {previewDoc.previewLines?.join('\n') || 'Sample document record attached.'}
                </pre>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
