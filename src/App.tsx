import { useEffect, useMemo, useState } from 'react';
import {
  LayoutDashboard,
  ListOrdered,
  FolderOpen,
  FileCheck2,
  AlertTriangle,
  ShieldCheck,
  FileArchive,
  History,
  Settings,
  Search,
  Plus,
  Bell,
  Play,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
  CheckCircle2,
} from 'lucide-react';
import type {
  ActivityLogEntry,
  AppNotification,
  NavSection,
  TransactionRecord,
  WorkspaceSettings,
} from './types/receivra';
import {
  INITIAL_ACTIVITY_LOGS,
  INITIAL_NOTIFICATIONS,
  INITIAL_TRANSACTIONS,
  PRIMARY_DEMO_TX_ID,
} from './data/sampleTransactions';
import {
  buildClarificationDraft,
  downloadEvidencePdf,
  formatINR,
  verifyTransaction,
} from './utils/verificationEngine';
import { OverviewScreen } from './components/OverviewScreen';
import { TransactionsScreen } from './components/TransactionsScreen';
import { DocumentCenterScreen } from './components/DocumentCenterScreen';
import { VerificationScreen } from './components/VerificationScreen';
import { DiscrepancyCenterScreen } from './components/DiscrepancyCenterScreen';
import { PaymentReadinessScreen } from './components/PaymentReadinessScreen';
import { EvidenceVaultScreen } from './components/EvidenceVaultScreen';
import { ActivityHistoryScreen } from './components/ActivityHistoryScreen';
import { SettingsScreen } from './components/SettingsScreen';
import { NewTransactionModal } from './components/NewTransactionModal';
import { GUIDED_DEMO_STEPS, GuidedDemoOverlay } from './components/GuidedDemoOverlay';

const STORAGE_KEY = 'receivra_ai_saas_v2';

const DEFAULT_SETTINGS: WorkspaceSettings = {
  themeContrast: 'charcoal',
  autoRunOnEdit: true,
  showRuleFormula: true,
};

const NAV_ITEMS: { id: NavSection; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'transactions', label: 'Transactions', icon: ListOrdered },
  { id: 'documents', label: 'Document Center', icon: FolderOpen },
  { id: 'verification', label: 'AI Verification', icon: FileCheck2 },
  { id: 'discrepancies', label: 'Discrepancy Center', icon: AlertTriangle },
  { id: 'readiness', label: 'Payment Readiness', icon: ShieldCheck },
  { id: 'evidence', label: 'Evidence Vault', icon: FileArchive },
  { id: 'activity', label: 'Activity History', icon: History },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function App() {
  const [section, setSection] = useState<NavSection>('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [newTxOpen, setNewTxOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [guidedOpen, setGuidedOpen] = useState(false);
  const [guidedStepIndex, setGuidedStepIndex] = useState(0);

  const [transactions, setTransactions] = useState<TransactionRecord[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.transactions) && parsed.transactions.length > 0) {
          return parsed.transactions;
        }
      }
    } catch {
      // ignore
    }
    return INITIAL_TRANSACTIONS;
  });

  const [activeTxId, setActiveTxId] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.activeTxId) return parsed.activeTxId;
      }
    } catch {
      // ignore
    }
    return PRIMARY_DEMO_TX_ID;
  });

  const [logs, setLogs] = useState<ActivityLogEntry[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.logs)) return parsed.logs;
      }
    } catch {
      // ignore
    }
    return INITIAL_ACTIVITY_LOGS;
  });

  const [notifications, setNotifications] = useState<AppNotification[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.notifications)) return parsed.notifications;
      }
    } catch {
      // ignore
    }
    return INITIAL_NOTIFICATIONS;
  });

  const [settings, setSettings] = useState<WorkspaceSettings>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.settings) return { ...DEFAULT_SETTINGS, ...parsed.settings };
      }
    } catch {
      // ignore
    }
    return DEFAULT_SETTINGS;
  });

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ transactions, activeTxId, logs, notifications, settings })
      );
    } catch {
      // ignore
    }
  }, [transactions, activeTxId, logs, notifications, settings]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const appendLog = (
    transactionRef: string,
    actionType: ActivityLogEntry['actionType'],
    description: string
  ) => {
    const entry: ActivityLogEntry = {
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
      transactionRef,
      actionType,
      description,
    };
    setLogs((prev) => [entry, ...prev]);
  };

  const activeTx = useMemo(
    () => transactions.find((t) => t.id === activeTxId) || transactions[0],
    [transactions, activeTxId]
  );

  const openDiscrepancyCount = useMemo(
    () => transactions.reduce((sum, tx) => sum + verifyTransaction(tx).issues.length, 0),
    [transactions]
  );

  const unreadNotifs = notifications.filter((n) => !n.read).length;

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return transactions
      .filter(
        (t) =>
          t.invRef.toLowerCase().includes(q) ||
          t.poRef.toLowerCase().includes(q) ||
          t.buyerName.toLowerCase().includes(q) ||
          t.supplierName.toLowerCase().includes(q)
      )
      .slice(0, 5);
  }, [transactions, searchQuery]);

  const handleUpdateTx = (
    id: string,
    patch: Partial<TransactionRecord>,
    logMsg?: string
  ) => {
    setTransactions((prev) =>
      prev.map((tx) => (tx.id === id ? { ...tx, ...patch } : tx))
    );
    if (logMsg) {
      const target = transactions.find((t) => t.id === id);
      appendLog(target?.invRef || id, 'Field Corrected', logMsg);
    }
  };

  const handleRunVerification = (id: string) => {
    const target = transactions.find((t) => t.id === id);
    if (!target) return;
    const result = verifyTransaction(target);
    const now = new Date().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    setTransactions((prev) =>
      prev.map((tx) =>
        tx.id === id ? { ...tx, hasBeenVerified: true, lastVerifiedAt: now } : tx
      )
    );

    appendLog(
      target.invRef,
      result.issues.length > 0 ? 'Discrepancy Detected' : 'Readiness Updated',
      result.issues.length > 0
        ? `Verification flagged ${result.issues.length} issue(s) — Status: ${result.readiness}`
        : `All 6 checks passed — Status: Ready for Submission`
    );

    showToast(
      result.issues.length > 0
        ? `${target.invRef}: ${result.issues.length} issue(s) flagged (${result.readiness})`
        : `${target.invRef}: Ready for Submission (100%)`
    );
  };

  const handleCreateTransaction = (newTx: TransactionRecord) => {
    setTransactions((prev) => [newTx, ...prev]);
    setActiveTxId(newTx.id);
    setSection('verification');
    appendLog(
      newTx.invRef,
      'Transaction Created',
      `Created ${newTx.invRef} for ${newTx.buyerName} (${formatINR(newTx.invoiceAmount)})`
    );
    showToast(`Created ${newTx.invRef}`);
  };

  const handleLoadSampleSet = () => {
    const base = INITIAL_TRANSACTIONS[0];
    setTransactions((prev) =>
      prev.map((tx) => (tx.id === PRIMARY_DEMO_TX_ID ? { ...base } : tx))
    );
    setActiveTxId(PRIMARY_DEMO_TX_ID);
    appendLog(base.invRef, 'Document Uploaded', 'Reloaded primary sample set (PO/DN/INV-2026-001)');
    showToast('Loaded sample transaction INV-2026-001');
  };

  const handleResetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setTransactions(INITIAL_TRANSACTIONS);
    setActiveTxId(PRIMARY_DEMO_TX_ID);
    setLogs(INITIAL_ACTIVITY_LOGS);
    setNotifications(INITIAL_NOTIFICATIONS);
    setSettings(DEFAULT_SETTINGS);
    showToast('Demo workspace reset to initial sample state');
  };

  const handleGuidedStepChange = (nextIdx: number) => {
    setGuidedStepIndex(nextIdx);
    const step = GUIDED_DEMO_STEPS[nextIdx];
    if (step) setSection(step.targetSection);
  };

  const handleExecuteGuidedAction = (stepNumber: number) => {
    const primary = transactions.find((t) => t.id === PRIMARY_DEMO_TX_ID) || transactions[0];
    if (!primary) return;

    if (stepNumber === 1) {
      handleLoadSampleSet();
      handleGuidedStepChange(1);
    } else if (stepNumber === 3) {
      handleRunVerification(primary.id);
      handleGuidedStepChange(3);
    } else if (stepNumber === 5) {
      const res = verifyTransaction(primary);
      const draft = buildClarificationDraft(primary, res);
      handleUpdateTx(
        primary.id,
        { clarificationDraft: draft, draftApproved: true },
        `Generated & approved clarification draft for ${primary.invRef}`
      );
      showToast('Clarification draft generated & approved');
      handleGuidedStepChange(5);
    } else if (stepNumber === 6) {
      handleUpdateTx(
        primary.id,
        { billedQty: 98, invoiceAmount: 49000, invUnitPrice: 500 },
        `Corrected ${primary.invRef} to 98 delivered units (₹49,000)`
      );
      showToast('Invoice updated to 98 units / ₹49,000');
      handleGuidedStepChange(6);
    } else if (stepNumber === 7) {
      handleUpdateTx(
        primary.id,
        { deliveryAcceptance: 'Confirmed' },
        `Confirmed delivery acceptance on ${primary.dnRef}`
      );
      showToast('Delivery acceptance confirmed');
      handleGuidedStepChange(7);
    } else if (stepNumber === 8) {
      handleUpdateTx(
        primary.id,
        { poReconciledPendingQty: 2 },
        `Reconciled remaining 2 units on ${primary.poRef} as pending delivery`
      );
      showToast('Remaining 2 PO units reconciled as pending');
      handleGuidedStepChange(8);
    } else if (stepNumber === 9) {
      handleRunVerification(primary.id);
      handleGuidedStepChange(9);
    } else if (stepNumber === 11) {
      downloadEvidencePdf(primary);
      appendLog(primary.invRef, 'Evidence Exported', `Downloaded PDF Evidence Report for ${primary.invRef}`);
      showToast(`Downloaded Evidence Report for ${primary.invRef}`);
    }
  };

  const mainBg = settings.themeContrast === 'elevated' ? 'bg-[#161A20]' : 'bg-[#101318]';

  const SidebarNav = (
    <div className="flex flex-col h-full justify-between py-5 px-3">
      <div className="space-y-6">
        <div className="px-2 flex items-center justify-between">
          {!sidebarCollapsed && (
            <span className="text-sm font-bold tracking-[0.14em] text-[#F5F2E9]">
              RECEIVRA <span className="text-[#D4AF37]">AI</span>
            </span>
          )}
          <button
            onClick={() => setSidebarCollapsed((p) => !p)}
            className="hidden lg:inline-flex p-1.5 rounded text-[#9FA4AC] hover:text-[#F5F2E9] hover:bg-white/5 cursor-pointer"
            title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
        </div>

        <nav className="space-y-1" aria-label="Application navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setSection(item.id);
                  setMobileDrawerOpen(false);
                }}
                title={sidebarCollapsed ? item.label : undefined}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-[4px] text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#3B3424] text-[#E4C578]'
                    : 'text-[#B4B6B9] hover:text-[#F5F2E9] hover:bg-white/[0.04]'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      active ? 'text-[#D4AF37]' : 'text-[#8E939B]'
                    }`}
                  />
                  {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                </span>
                {!sidebarCollapsed && item.id === 'discrepancies' && openDiscrepancyCount > 0 && (
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#D4AF37]/20 text-[#E4C578]">
                    {openDiscrepancyCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {!sidebarCollapsed && (
        <div className="px-3 pt-4 border-t border-white/10 space-y-1">
          <p className="text-[10px] font-semibold tracking-[0.16em] text-[#D4AF37] uppercase">
            Demo Workspace
          </p>
          <p className="text-[10px] text-[#7E848E]">Rule-based prototype · Local persistence</p>
        </div>
      )}
    </div>
  );

  return (
    <div className={`min-h-screen ${mainBg} text-[#F5F2E9] flex flex-col lg:flex-row`}>
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden lg:block bg-[#191D23] border-r border-white/10 shrink-0 sticky top-0 h-screen transition-all duration-200 ${
          sidebarCollapsed ? 'w-16' : 'w-60'
        }`}
      >
        {SidebarNav}
      </aside>

      {/* Mobile Drawer */}
      {mobileDrawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-black/70 backdrop-blur-sm">
          <div className="w-64 h-full bg-[#191D23] border-r border-white/10 relative">
            <button
              onClick={() => setMobileDrawerOpen(false)}
              className="absolute top-4 right-3 p-1 text-[#9FA4AC] hover:text-[#F5F2E9]"
              aria-label="Close navigation"
            >
              <X className="w-5 h-5" />
            </button>
            {SidebarNav}
          </div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Navigation Bar */}
        <header className="h-16 bg-[#101318]/95 backdrop-blur-md border-b border-white/10 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileDrawerOpen(true)}
              className="lg:hidden p-1.5 text-[#F5F2E9] hover:text-[#D4AF37]"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <span className="lg:hidden text-sm font-bold tracking-[0.12em]">
              RECEIVRA <span className="text-[#D4AF37]">AI</span>
            </span>

            {/* Global Search */}
            <div className="relative hidden sm:block w-64 md:w-80">
              <Search className="w-3.5 h-3.5 text-[#8E939B] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search invoices, POs, buyers..."
                className="w-full bg-[#191D23] border border-white/10 focus:border-[#D4AF37] rounded-[4px] pl-8 pr-3 py-1.5 text-xs text-[#F5F2E9] outline-none"
              />
              {searchFocused && searchResults.length > 0 && (
                <div className="absolute left-0 right-0 top-full mt-1.5 bg-[#191D23] border border-white/15 rounded-[4px] shadow-2xl overflow-hidden z-40">
                  {searchResults.map((tx) => (
                    <button
                      key={tx.id}
                      onMouseDown={() => {
                        setActiveTxId(tx.id);
                        setSection('verification');
                        setSearchQuery('');
                      }}
                      className="w-full text-left px-3 py-2 text-xs hover:bg-white/5 flex items-center justify-between cursor-pointer"
                    >
                      <span className="font-mono font-semibold text-[#D4AF37]">{tx.invRef}</span>
                      <span className="text-[#B4B6B9] truncate ml-2">{tx.buyerName}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Top Controls */}
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={() => {
                setGuidedStepIndex(0);
                setGuidedOpen(true);
                setSection('documents');
              }}
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] border border-[#D4AF37]/50 text-[#E9D6A0] hover:bg-[#D4AF37]/10 text-xs font-medium cursor-pointer"
            >
              <Play className="w-3 h-3" />
              Start Guided Demo
            </button>

            <button
              onClick={() => setNewTxOpen(true)}
              className="gold-gradient text-[#101318] font-semibold text-xs px-3 sm:px-3.5 py-1.5 rounded-[4px] inline-flex items-center gap-1.5 hover:brightness-105 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">New Transaction</span>
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => setNotifOpen((p) => !p)}
                className="p-2 rounded-[4px] bg-[#191D23] border border-white/10 hover:border-[#D4AF37]/50 text-[#B4B6B9] hover:text-[#F5F2E9] relative cursor-pointer"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadNotifs > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#D4AF37] text-[#101318] text-[9px] font-bold flex items-center justify-center">
                    {unreadNotifs}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 top-full mt-2 w-80 bg-[#191D23] border border-white/15 rounded-[6px] shadow-2xl z-40 overflow-hidden">
                  <div className="px-4 py-2.5 border-b border-white/10 flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#F5F2E9]">Notifications</span>
                    <button
                      onClick={() =>
                        setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
                      }
                      className="text-[11px] text-[#D4AF37] hover:underline cursor-pointer"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="divide-y divide-white/10 max-h-72 overflow-auto">
                    {notifications.map((n) => (
                      <button
                        key={n.id}
                        onClick={() => {
                          setNotifications((prev) =>
                            prev.map((x) => (x.id === n.id ? { ...x, read: true } : x))
                          );
                          if (n.transactionId) setActiveTxId(n.transactionId);
                          if (n.targetSection) setSection(n.targetSection);
                          setNotifOpen(false);
                        }}
                        className={`w-full text-left p-3.5 text-xs hover:bg-white/5 cursor-pointer ${
                          !n.read ? 'bg-[#3B3424]/25' : ''
                        }`}
                      >
                        <p className="font-semibold text-[#F5F2E9]">{n.title}</p>
                        <p className="text-[#9FA4AC] mt-0.5">{n.message}</p>
                        <p className="text-[10px] text-[#7E848E] mt-1">{n.timestamp}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Demo Workspace Profile Pill */}
            <div className="hidden xl:flex items-center gap-2 pl-2 border-l border-white/10">
              <div className="w-7 h-7 rounded-full bg-[#3B3424] border border-[#D4AF37]/60 flex items-center justify-center text-[10px] font-bold text-[#D4AF37]">
                DW
              </div>
              <div className="text-[11px] leading-tight">
                <p className="font-medium text-[#F5F2E9]">Demo Workspace</p>
                <p className="text-[#8E939B]">Prototype Mode</p>
              </div>
            </div>
          </div>
        </header>

        {/* Dynamic Workspace Content */}
        <main
          className={`flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto ${
            guidedOpen ? 'pb-72' : ''
          }`}
        >
          {section === 'overview' && (
            <OverviewScreen
              transactions={transactions}
              activeTxId={activeTx.id}
              onSelectTx={(id, target) => {
                setActiveTxId(id);
                if (target) setSection(target);
              }}
              onNavigate={setSection}
              onOpenNewTransaction={() => setNewTxOpen(true)}
              onStartGuidedDemo={() => {
                setGuidedStepIndex(0);
                setGuidedOpen(true);
                setSection('documents');
              }}
            />
          )}

          {section === 'transactions' && (
            <TransactionsScreen
              transactions={transactions}
              activeTxId={activeTx.id}
              searchQuery={searchQuery}
              onSelectTx={(id, target) => {
                setActiveTxId(id);
                if (target) setSection(target);
              }}
              onOpenNewTransaction={() => setNewTxOpen(true)}
            />
          )}

          {section === 'documents' && (
            <DocumentCenterScreen
              transactions={transactions}
              activeTx={activeTx}
              onSelectTx={setActiveTxId}
              onUpdateTx={handleUpdateTx}
              onLoadSampleSet={handleLoadSampleSet}
              onOpenNewTransaction={() => setNewTxOpen(true)}
              onNavigate={setSection}
            />
          )}

          {section === 'verification' && (
            <VerificationScreen
              transactions={transactions}
              activeTx={activeTx}
              onSelectTx={setActiveTxId}
              onUpdateTx={handleUpdateTx}
              onRunVerification={handleRunVerification}
              onNavigate={setSection}
            />
          )}

          {section === 'discrepancies' && (
            <DiscrepancyCenterScreen
              transactions={transactions}
              activeTx={activeTx}
              onSelectTx={setActiveTxId}
              onUpdateTx={handleUpdateTx}
              onRunVerification={handleRunVerification}
              onNavigate={setSection}
            />
          )}

          {section === 'readiness' && (
            <PaymentReadinessScreen
              transactions={transactions}
              activeTx={activeTx}
              onSelectTx={setActiveTxId}
              onNavigate={setSection}
            />
          )}

          {section === 'evidence' && (
            <EvidenceVaultScreen
              transactions={transactions}
              activeTx={activeTx}
              onSelectTx={setActiveTxId}
              onLogEvidenceExport={(txRef, fmt) => {
                appendLog(txRef, 'Evidence Exported', `Exported ${fmt} evidence record for ${txRef}`);
                showToast(`Exported ${fmt} evidence record for ${txRef}`);
              }}
              onNavigate={setSection}
            />
          )}

          {section === 'activity' && <ActivityHistoryScreen logs={logs} />}

          {section === 'settings' && (
            <SettingsScreen
              settings={settings}
              onUpdateSettings={(patch) => setSettings((p) => ({ ...p, ...patch }))}
              onRestartGuidedDemo={() => {
                setGuidedStepIndex(0);
                setGuidedOpen(true);
                setSection('documents');
              }}
              onResetDemoData={handleResetDemoData}
            />
          )}
        </main>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-4 left-4 z-50 bg-[#191D23] border border-[#D4AF37]/60 text-[#F5F2E9] px-4 py-2.5 rounded-[4px] shadow-xl flex items-center gap-2 text-xs">
          <CheckCircle2 className="w-4 h-4 text-[#D4AF37] shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* New Transaction Modal */}
      <NewTransactionModal
        open={newTxOpen}
        onClose={() => setNewTxOpen(false)}
        onCreate={handleCreateTransaction}
        nextIndex={transactions.length + 1}
      />

      {/* 11-Step Guided Demo Walkthrough */}
      <GuidedDemoOverlay
        active={guidedOpen}
        stepIndex={guidedStepIndex}
        onStepChange={handleGuidedStepChange}
        onExecuteStepAction={handleExecuteGuidedAction}
        onClose={() => setGuidedOpen(false)}
        onRestart={() => {
          handleLoadSampleSet();
          setGuidedStepIndex(0);
          setSection('documents');
        }}
      />
    </div>
  );
}

export default App;
