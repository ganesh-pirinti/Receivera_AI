import { jsPDF } from 'jspdf';
import type {
  MismatchedFields,
  ReadinessCheckItem,
  ReadinessStatus,
  TransactionRecord,
  VerificationIssue,
  VerificationResult,
} from '../types/receivra';

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function verifyTransaction(tx: TransactionRecord): VerificationResult {
  const issues: VerificationIssue[] = [];
  const mismatchedFields: MismatchedFields = {
    poQty: false,
    deliveredQty: false,
    billedQty: false,
    unitPrice: false,
    invoiceAmount: false,
    deliveryAcceptance: false,
    poRef: false,
    supplier: false,
    missingDocs: false,
  };

  // 1. Document Completeness
  const missingDocsList: string[] = [];
  if (!tx.hasPo) missingDocsList.push('Purchase Order');
  if (!tx.hasDeliveryNote) missingDocsList.push('Delivery Note');
  if (!tx.hasInvoice) missingDocsList.push('Invoice');

  const docCompletenessPassed = missingDocsList.length === 0;
  if (!docCompletenessPassed) {
    mismatchedFields.missingDocs = true;
    issues.push({
      id: `${tx.id}-missing-docs`,
      transactionId: tx.id,
      transactionRef: tx.invRef || tx.poRef,
      issueType: 'Missing Required Documentation',
      affectedDocument: 'Document Set',
      expectedValue: 'PO, Delivery Note & Invoice',
      actualValue: `Missing: ${missingDocsList.join(', ')}`,
      financialImpact: tx.invoiceAmount || tx.poTotal,
      status: 'Open',
      suggestedAction: `Upload or attach the missing ${missingDocsList.join(' and ')} in Document Center.`,
      severity: 'critical',
    });
  }

  // 2. Quantity Consistency
  const qtyDiffBilledVsDelivered = tx.billedQty - tx.deliveredQty;
  const quantityMismatch = tx.hasDeliveryNote && tx.hasInvoice ? Math.abs(qtyDiffBilledVsDelivered) : 0;
  const effectivePoCovered = tx.deliveredQty + tx.poReconciledPendingQty;
  const poQtyUnreconciled = tx.hasPo && tx.hasDeliveryNote && effectivePoCovered !== tx.poQty;

  if (tx.hasDeliveryNote && tx.hasInvoice && quantityMismatch > 0) {
    mismatchedFields.deliveredQty = true;
    mismatchedFields.billedQty = true;
    issues.push({
      id: `${tx.id}-qty-mismatch`,
      transactionId: tx.id,
      transactionRef: tx.invRef,
      issueType: 'Quantity Mismatch',
      affectedDocument: 'Invoice',
      expectedValue: `${tx.deliveredQty} units (delivered)`,
      actualValue: `${tx.billedQty} units (billed)`,
      financialImpact: quantityMismatch * tx.poUnitPrice,
      status: 'Open',
      suggestedAction:
        qtyDiffBilledVsDelivered > 0
          ? `Adjust invoice quantity from ${tx.billedQty} to ${tx.deliveredQty} units (${formatINR(
              tx.deliveredQty * tx.poUnitPrice
            )}) or issue a credit note.`
          : `Verify short-billing of ${quantityMismatch} units against ${tx.dnRef}.`,
      severity: 'amber',
    });
  } else if (poQtyUnreconciled && tx.billedQty !== tx.poQty) {
    mismatchedFields.poQty = true;
    issues.push({
      id: `${tx.id}-po-pending`,
      transactionId: tx.id,
      transactionRef: tx.invRef,
      issueType: 'Unreconciled PO Balance',
      affectedDocument: 'Purchase Order',
      expectedValue: `${tx.poQty} units ordered`,
      actualValue: `${tx.deliveredQty} delivered (${tx.poQty - tx.deliveredQty} unreconciled)`,
      financialImpact: 0,
      status: 'Open',
      suggestedAction: `Reconcile the remaining ${tx.poQty - tx.deliveredQty} units on ${tx.poRef} as pending delivery.`,
      severity: 'amber',
    });
  }

  // 3. Price Consistency
  const priceMismatch = tx.hasPo && tx.hasInvoice && tx.poUnitPrice !== tx.invUnitPrice;
  if (priceMismatch) {
    mismatchedFields.unitPrice = true;
    issues.push({
      id: `${tx.id}-price-mismatch`,
      transactionId: tx.id,
      transactionRef: tx.invRef,
      issueType: 'Unit Price Variance',
      affectedDocument: 'Invoice',
      expectedValue: `${formatINR(tx.poUnitPrice)} / unit`,
      actualValue: `${formatINR(tx.invUnitPrice)} / unit`,
      financialImpact: Math.abs(tx.poUnitPrice - tx.invUnitPrice) * tx.billedQty,
      status: 'Open',
      suggestedAction: `Update invoice unit price to match PO rate (${formatINR(tx.poUnitPrice)}/unit).`,
      severity: 'amber',
    });
  }

  // 4. Invoice Amount Consistency & Reference/Supplier checks
  const expectedDeliveredAmount = tx.deliveredQty * tx.poUnitPrice;
  const expectedBilledAmount = tx.billedQty * tx.invUnitPrice;
  const potentialOverbilling =
    tx.hasDeliveryNote && tx.hasInvoice ? Math.max(0, tx.invoiceAmount - expectedDeliveredAmount) : 0;

  const amountMathMismatch = tx.hasInvoice && tx.invoiceAmount !== expectedBilledAmount;
  const amountVsDeliveredMismatch =
    tx.hasDeliveryNote && tx.hasInvoice && tx.invoiceAmount !== expectedDeliveredAmount;

  if (amountMathMismatch || (amountVsDeliveredMismatch && quantityMismatch === 0 && !priceMismatch)) {
    mismatchedFields.invoiceAmount = true;
    issues.push({
      id: `${tx.id}-amount-mismatch`,
      transactionId: tx.id,
      transactionRef: tx.invRef,
      issueType: potentialOverbilling > 0 ? 'Potential Overbilling' : 'Invoice Amount Variance',
      affectedDocument: 'Invoice',
      expectedValue: formatINR(expectedDeliveredAmount),
      actualValue: formatINR(tx.invoiceAmount),
      financialImpact: Math.abs(tx.invoiceAmount - expectedDeliveredAmount),
      status: 'Open',
      suggestedAction: `Correct invoice total to ${formatINR(expectedDeliveredAmount)}.`,
      severity: 'amber',
    });
  }

  if (tx.hasPo && tx.hasInvoice && tx.invPoRef.trim() !== tx.poRef.trim()) {
    mismatchedFields.poRef = true;
    issues.push({
      id: `${tx.id}-poref-mismatch`,
      transactionId: tx.id,
      transactionRef: tx.invRef,
      issueType: 'PO Reference Mismatch',
      affectedDocument: 'Invoice',
      expectedValue: tx.poRef,
      actualValue: tx.invPoRef || 'Blank',
      financialImpact: 0,
      status: 'Open',
      suggestedAction: `Align invoice PO reference to ${tx.poRef}.`,
      severity: 'amber',
    });
  }

  if (
    tx.hasPo &&
    tx.hasInvoice &&
    tx.invSupplierName.trim().toLowerCase() !== tx.supplierName.trim().toLowerCase()
  ) {
    mismatchedFields.supplier = true;
    issues.push({
      id: `${tx.id}-supplier-mismatch`,
      transactionId: tx.id,
      transactionRef: tx.invRef,
      issueType: 'Supplier Name Mismatch',
      affectedDocument: 'Invoice',
      expectedValue: tx.supplierName,
      actualValue: tx.invSupplierName,
      financialImpact: 0,
      status: 'Open',
      suggestedAction: `Ensure supplier entity name matches ${tx.supplierName}.`,
      severity: 'amber',
    });
  }

  // 5. Delivery Acceptance
  const deliveryAccepted = tx.hasDeliveryNote && tx.deliveryAcceptance === 'Confirmed';
  if (tx.hasDeliveryNote && !deliveryAccepted) {
    mismatchedFields.deliveryAcceptance = true;
    issues.push({
      id: `${tx.id}-delivery-acceptance`,
      transactionId: tx.id,
      transactionRef: tx.invRef,
      issueType: 'Delivery Acceptance Missing',
      affectedDocument: 'Delivery Note',
      expectedValue: 'Confirmed',
      actualValue: tx.deliveryAcceptance,
      financialImpact: 0,
      status: 'Open',
      suggestedAction: `Obtain or record buyer delivery acceptance confirmation on ${tx.dnRef}.`,
      severity: 'amber',
    });
  }

  // Checklist (6 transparent rule checks)
  const quantityConsistent = tx.hasDeliveryNote && tx.hasInvoice && quantityMismatch === 0 && !poQtyUnreconciled;
  const priceConsistent = tx.hasPo && tx.hasInvoice && !priceMismatch;
  const amountConsistent =
    tx.hasDeliveryNote && tx.hasInvoice && !amountMathMismatch && !amountVsDeliveredMismatch;
  const noUnresolvedDiscrepancies = issues.length === 0;

  const checklist: ReadinessCheckItem[] = [
    {
      key: 'completeness',
      label: 'Document Completeness',
      passed: docCompletenessPassed,
      detail: docCompletenessPassed
        ? 'PO, Delivery Note, and Invoice present'
        : `Missing: ${missingDocsList.join(', ')}`,
    },
    {
      key: 'quantity',
      label: 'Quantity Consistency',
      passed: quantityConsistent,
      detail: quantityConsistent
        ? `${tx.billedQty} billed = ${tx.deliveredQty} delivered${
            tx.poReconciledPendingQty > 0 ? ` (${tx.poReconciledPendingQty} PO pending)` : ''
          }`
        : `Mismatch: ${quantityMismatch} units (PO ${tx.poQty} / DN ${tx.deliveredQty} / INV ${tx.billedQty})`,
    },
    {
      key: 'price',
      label: 'Price Consistency',
      passed: priceConsistent,
      detail: priceConsistent
        ? `${formatINR(tx.poUnitPrice)}/unit matches PO`
        : `PO ${formatINR(tx.poUnitPrice)} vs INV ${formatINR(tx.invUnitPrice)}`,
    },
    {
      key: 'amount',
      label: 'Invoice Amount Consistency',
      passed: amountConsistent,
      detail: amountConsistent
        ? `${formatINR(tx.invoiceAmount)} matches delivered value`
        : `Expected ${formatINR(expectedDeliveredAmount)} vs Billed ${formatINR(tx.invoiceAmount)}`,
    },
    {
      key: 'acceptance',
      label: 'Delivery Acceptance',
      passed: deliveryAccepted,
      detail: deliveryAccepted ? `${tx.dnRef} confirmed` : `${tx.dnRef} acceptance pending`,
    },
    {
      key: 'discrepancies',
      label: 'Zero Unresolved Discrepancies',
      passed: noUnresolvedDiscrepancies,
      detail: noUnresolvedDiscrepancies
        ? 'All rule checks passed'
        : `${issues.length} open ${issues.length === 1 ? 'issue' : 'issues'}`,
    },
  ];

  const passedCount = checklist.filter((c) => c.passed).length;
  const readinessPercent = Math.round((passedCount / checklist.length) * 100);

  let readiness: ReadinessStatus;
  if (!docCompletenessPassed) {
    readiness = 'Missing Documents';
  } else if (
    issues.length === 1 &&
    issues[0].id.endsWith('-delivery-acceptance')
  ) {
    readiness = 'Awaiting Acceptance';
  } else if (issues.length === 0) {
    readiness = 'Ready for Submission';
  } else {
    readiness = 'Review Required';
  }

  return {
    readiness,
    readinessPercent,
    checklist,
    issues,
    quantityMismatch,
    potentialOverbilling,
    mismatchedFields,
  };
}

export function buildClarificationDraft(
  tx: TransactionRecord,
  result: VerificationResult
): string {
  if (result.issues.length === 0) {
    return `Subject: Payment Readiness Confirmation — ${tx.invRef} (${tx.poRef})

Dear ${tx.buyerName} Accounts Payable Team,

All supporting records for ${tx.invRef} against ${tx.poRef} and ${tx.dnRef} have been verified:
• Delivered & Accepted Quantity: ${tx.deliveredQty} units
• Billed Amount: ${formatINR(tx.invoiceAmount)}
• Delivery Acceptance: ${tx.deliveryAcceptance}

Please proceed with scheduled payment processing.

Regards,
${tx.supplierName}`;
  }

  const lines = result.issues.map(
    (issue, idx) =>
      `${idx + 1}. ${issue.issueType} (${issue.affectedDocument}): Expected ${issue.expectedValue}, found ${issue.actualValue}.${
        issue.financialImpact > 0 ? ` Variance: ${formatINR(issue.financialImpact)}.` : ''
      }`
  );

  return `Subject: Pre-Submission Verification Clarification — ${tx.invRef} / ${tx.poRef}

Dear ${tx.buyerName} Team,

During our pre-submission 3-way check for ${tx.invRef}, our verification rules flagged the following item(s) before dispatch:

${lines.join('\n')}

Proposed Resolution:
• Align ${tx.invRef} to ${tx.deliveredQty} delivered units (${formatINR(tx.deliveredQty * tx.poUnitPrice)}).
• Record delivery acceptance confirmation for ${tx.dnRef}.
${
  tx.poQty > tx.deliveredQty
    ? `• Track remaining ${tx.poQty - tx.deliveredQty} units on ${tx.poRef} as pending delivery.`
    : ''
}

Please confirm so we can finalize the payment-ready submission pack.

Prepared in Receivra AI (Prototype Verification Draft — Human Review Required)
${tx.supplierName}`;
}

export function parseCsvRecord(csvText: string): Partial<TransactionRecord> | null {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return null;

  const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
  const values = lines[1].split(',').map((v) => v.trim());

  const num = (keys: string[]) => {
    const idx = headers.findIndex((h) => keys.some((k) => h.includes(k)));
    if (idx === -1) return undefined;
    const cleaned = values[idx]?.replace(/[^0-9.-]/g, '');
    const n = Number(cleaned);
    return cleaned !== '' && Number.isFinite(n) ? n : undefined;
  };
  const str = (keys: string[]) => {
    const idx = headers.findIndex((h) => keys.some((k) => h.includes(k)));
    return idx !== -1 && values[idx] ? values[idx] : undefined;
  };

  const poQty = num(['po_qty', 'ordered']);
  const unitPrice = num(['unit_price', 'rate', 'price']);
  const deliveredQty = num(['delivered_qty', 'delivered']);
  const billedQty = num(['billed_qty', 'invoice_qty', 'billed']);
  const invoiceAmount = num(['invoice_amount', 'amount']);

  if (
    poQty === undefined &&
    deliveredQty === undefined &&
    billedQty === undefined &&
    invoiceAmount === undefined
  ) {
    return null;
  }

  const pQty = poQty ?? 100;
  const price = unitPrice ?? 500;
  const bQty = billedQty ?? pQty;

  return {
    poRef: str(['po_ref', 'po_number']) || undefined,
    dnRef: str(['dn_ref', 'dn_number']) || undefined,
    invRef: str(['inv_ref', 'invoice_number']) || undefined,
    buyerName: str(['buyer']) || undefined,
    supplierName: str(['supplier']) || undefined,
    poQty: pQty,
    poUnitPrice: price,
    poTotal: pQty * price,
    deliveredQty: deliveredQty ?? pQty,
    billedQty: bQty,
    invUnitPrice: price,
    invoiceAmount: invoiceAmount ?? bQty * price,
    deliveryAcceptance:
      str(['acceptance'])?.toLowerCase() === 'confirmed' ? 'Confirmed' : 'Pending',
  };
}

export function exportTransactionsCsv(
  transactions: TransactionRecord[],
  filename = 'Receivra-Evidence-Export.csv'
): void {
  const header = [
    'Invoice Ref',
    'PO Ref',
    'DN Ref',
    'Buyer',
    'Supplier',
    'PO Qty',
    'Delivered Qty',
    'Billed Qty',
    'Unit Price (INR)',
    'Invoice Amount (INR)',
    'Delivery Acceptance',
    'Readiness Status',
    'Readiness %',
    'Open Issues',
    'Last Verified',
  ];

  const rows = transactions.map((tx) => {
    const res = verifyTransaction(tx);
    return [
      tx.invRef,
      tx.poRef,
      tx.dnRef,
      tx.buyerName,
      tx.supplierName,
      tx.poQty,
      tx.deliveredQty,
      tx.billedQty,
      tx.poUnitPrice,
      tx.invoiceAmount,
      tx.deliveryAcceptance,
      res.readiness,
      `${res.readinessPercent}%`,
      res.issues.map((i) => i.issueType).join(' | ') || 'None',
      tx.lastVerifiedAt || 'Not yet verified',
    ];
  });

  const csv = [header, ...rows]
    .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
    .join('\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadEvidencePdf(tx: TransactionRecord): void {
  const res = verifyTransaction(tx);
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const margin = 46;
  let y = 48;

  doc.setFillColor(16, 19, 24);
  doc.rect(0, 0, 595, 92, 'F');

  doc.setTextColor(212, 175, 55);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('RECEIVRA AI  ·  PROTOTYPE EVIDENCE RECORD (NOT LEGALLY CERTIFIED)', margin, 34);

  doc.setTextColor(245, 242, 233);
  doc.setFontSize(17);
  doc.text(`Transaction Evidence Pack — ${tx.invRef}`, margin, 60);

  y = 120;
  doc.setTextColor(16, 19, 24);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`Buyer: ${tx.buyerName}    |    Supplier: ${tx.supplierName}`, margin, y);
  y += 16;
  doc.text(
    `Generated: ${new Date().toLocaleString('en-IN')}    |    Last Verified: ${
      tx.lastVerifiedAt || 'Pending'
    }`,
    margin,
    y
  );

  y += 22;
  doc.setDrawColor(212, 175, 55);
  doc.line(margin, y, 595 - margin, y);

  y += 22;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('1. Original vs Current Document Values', margin, y);
  y += 18;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  const lines = [
    `Purchase Order (${tx.poRef}): ${tx.poQty} units @ INR ${tx.poUnitPrice} = INR ${tx.poTotal.toLocaleString(
      'en-IN'
    )}${tx.poReconciledPendingQty > 0 ? ` (Pending delivery reconciled: ${tx.poReconciledPendingQty} units)` : ''}`,
    `Delivery Note (${tx.dnRef}): ${tx.deliveredQty} units delivered (Original: ${tx.originalValues.deliveredQty}) | Acceptance: ${tx.deliveryAcceptance}`,
    `Invoice (${tx.invRef}): ${tx.billedQty} units billed (Original: ${tx.originalValues.billedQty}) | Amount: INR ${tx.invoiceAmount.toLocaleString(
      'en-IN'
    )} (Original: INR ${tx.originalValues.invoiceAmount.toLocaleString('en-IN')})`,
    `Readiness Status: ${res.readiness} (${res.readinessPercent}% checklist score)`,
  ];
  lines.forEach((l) => {
    const wrapped = doc.splitTextToSize(l, 595 - margin * 2);
    doc.text(wrapped, margin, y);
    y += wrapped.length * 14 + 4;
  });

  y += 12;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('2. Verification Checklist & Discrepancies', margin, y);
  y += 18;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);

  if (res.issues.length === 0) {
    doc.text('No open discrepancies. All 6 verification rules passed.', margin, y);
    y += 18;
  } else {
    res.issues.forEach((iss, i) => {
      const wrapped = doc.splitTextToSize(
        `${i + 1}. ${iss.issueType} (${iss.affectedDocument}): Expected ${iss.expectedValue}, Actual ${iss.actualValue}`,
        595 - margin * 2
      );
      doc.text(wrapped, margin, y);
      y += wrapped.length * 14 + 4;
    });
  }

  if (tx.reviewNotes.trim()) {
    y += 12;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('3. Human Review Notes', margin, y);
    y += 16;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    const notesWrapped = doc.splitTextToSize(tx.reviewNotes, 595 - margin * 2);
    doc.text(notesWrapped, margin, y);
    y += notesWrapped.length * 14 + 6;
  }

  if (tx.clarificationDraft.trim()) {
    y += 10;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text(`4. Clarification Draft (${tx.draftApproved ? 'Approved' : 'Draft'})`, margin, y);
    y += 16;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    const draftWrapped = doc.splitTextToSize(tx.clarificationDraft, 595 - margin * 2);
    doc.text(draftWrapped, margin, y);
  }

  doc.setFontSize(8);
  doc.setTextColor(115, 115, 115);
  doc.text(
    'PROTOTYPE RECORD: Generated by Receivra AI Demo Workspace. Not a legally certified or audited financial document.',
    margin,
    805
  );

  doc.save(`Receivra-Evidence-${tx.invRef}.pdf`);
}
