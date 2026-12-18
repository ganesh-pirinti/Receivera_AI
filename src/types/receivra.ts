export type NavSection =
  | 'overview'
  | 'transactions'
  | 'documents'
  | 'verification'
  | 'discrepancies'
  | 'readiness'
  | 'evidence'
  | 'activity'
  | 'settings';

export type ReadinessStatus =
  | 'Ready for Submission'
  | 'Review Required'
  | 'Missing Documents'
  | 'Awaiting Acceptance';

export type DeliveryAcceptanceStatus = 'Pending' | 'Confirmed';

export type DocumentRole = 'PO' | 'DeliveryNote' | 'Invoice';

export interface DocumentAttachment {
  id: string;
  role: DocumentRole;
  name: string;
  fileType: 'PDF' | 'CSV' | 'SAMPLE';
  sizeBytes: number;
  uploadedAt: string;
  confirmedManualFields: boolean;
  previewLines?: string[];
  objectUrl?: string;
}

export interface OriginalTransactionSnapshot {
  poQty: number;
  deliveredQty: number;
  billedQty: number;
  invoiceAmount: number;
  deliveryAcceptance: DeliveryAcceptanceStatus;
}

export interface TransactionRecord {
  id: string;
  buyerName: string;
  supplierName: string;
  createdAt: string;
  dueDate: string;

  // Purchase Order
  hasPo: boolean;
  poRef: string;
  poQty: number;
  poUnitPrice: number;
  poTotal: number;
  poReconciledPendingQty: number; // Remaining PO qty explicitly reconciled as pending delivery

  // Delivery Note
  hasDeliveryNote: boolean;
  dnRef: string;
  deliveredQty: number;
  deliveryAcceptance: DeliveryAcceptanceStatus;

  // Invoice
  hasInvoice: boolean;
  invRef: string;
  billedQty: number;
  invUnitPrice: number;
  invoiceAmount: number;
  invPoRef: string;
  invSupplierName: string;

  // Audit & Workflow
  originalValues: OriginalTransactionSnapshot;
  reviewNotes: string;
  clarificationDraft: string;
  draftApproved: boolean;
  hasBeenVerified: boolean;
  lastVerifiedAt: string | null;
  documents: DocumentAttachment[];
}

export interface VerificationIssue {
  id: string;
  transactionId: string;
  transactionRef: string;
  issueType: string;
  affectedDocument: 'Purchase Order' | 'Delivery Note' | 'Invoice' | 'Document Set';
  expectedValue: string;
  actualValue: string;
  financialImpact: number;
  status: 'Open' | 'Resolved';
  suggestedAction: string;
  severity: 'amber' | 'critical';
}

export interface ReadinessCheckItem {
  key: string;
  label: string;
  passed: boolean;
  detail: string;
}

export interface MismatchedFields {
  poQty: boolean;
  deliveredQty: boolean;
  billedQty: boolean;
  unitPrice: boolean;
  invoiceAmount: boolean;
  deliveryAcceptance: boolean;
  poRef: boolean;
  supplier: boolean;
  missingDocs: boolean;
}

export interface VerificationResult {
  readiness: ReadinessStatus;
  readinessPercent: number;
  checklist: ReadinessCheckItem[];
  issues: VerificationIssue[];
  quantityMismatch: number;
  potentialOverbilling: number;
  mismatchedFields: MismatchedFields;
}

export interface ActivityLogEntry {
  id: string;
  timestamp: string;
  transactionRef: string;
  actionType:
    | 'Transaction Created'
    | 'Document Uploaded'
    | 'Verification Run'
    | 'Discrepancy Detected'
    | 'Field Corrected'
    | 'Clarification Approved'
    | 'Readiness Updated'
    | 'Evidence Exported';
  description: string;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  transactionId?: string;
  targetSection?: NavSection;
}

export interface WorkspaceSettings {
  themeContrast: 'charcoal' | 'elevated';
  autoRunOnEdit: boolean;
  showRuleFormula: boolean;
}
