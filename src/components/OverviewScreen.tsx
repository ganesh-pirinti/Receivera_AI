import { useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  ArrowUpRight,
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileSearch,
  IndianRupee,
  Plus,
  Play,
} from 'lucide-react';
import type { NavSection, TransactionRecord } from '../types/receivra';
import { formatINR, verifyTransaction } from '../utils/verificationEngine';

interface OverviewScreenProps {
  transactions: TransactionRecord[];
  activeTxId: string;
  onSelectTx: (id: string, target?: NavSection) => void;
  onNavigate: (section: NavSection) => void;
  onOpenNewTransaction: () => void;
  onStartGuidedDemo: () => void;
}

const STATUS_COLORS: Record<string, string> = {
  'Ready for Submission': '#3FA672',
  'Review Required': '#D4AF37',
  'Awaiting Acceptance': '#C5A572',
  'Missing Documents': '#D96B6B',
};

export function OverviewScreen({
  transactions,
  activeTxId,
  onSelectTx,
  onNavigate,
  onOpenNewTransaction,
  onStartGuidedDemo,
}: OverviewScreenProps) {
  const computed = useMemo(() => {
    const items = transactions.map((tx) => ({
      tx,
      result: verifyTransaction(tx),
    }));

    const totalInvoiceValue = items.reduce((sum, i) => sum + i.tx.invoiceAmount, 0);
    const readyInvoiceValue = items
      .filter((i) => i.result.readiness === 'Ready for Submission')
      .reduce((sum, i) => sum + i.tx.invoiceAmount, 0);
    const reviewCount = items.filter((i) => i.result.readiness !== 'Ready for Submission').length;
    const totalDiscrepancies = items.reduce((sum, i) => sum + i.result.issues.length, 0);
    const pendingAcceptances = items.filter(
      (i) => i.tx.hasDeliveryNote && i.tx.deliveryAcceptance === 'Pending'
    ).length;

    const statusCounts: Record<string, { count: number; value: number }> = {
      'Ready for Submission': { count: 0, value: 0 },
      'Review Required': { count: 0, value: 0 },
      'Awaiting Acceptance': { count: 0, value: 0 },
      'Missing Documents': { count: 0, value: 0 },
    };

    items.forEach(({ tx, result }) => {
      statusCounts[result.readiness].count += 1;
      statusCounts[result.readiness].value += tx.invoiceAmount;
    });

    const chartData = Object.entries(statusCounts).map(([name, data]) => ({
      name,
      shortName:
        name === 'Ready for Submission'
          ? 'Ready'
          : name === 'Review Required'
            ? 'Review'
            : name === 'Awaiting Acceptance'
              ? 'Acceptance'
              : 'Missing Docs',
      count: data.count,
      value: data.value,
      color: STATUS_COLORS[name],
    }));

    const priorityIssues = items
      .flatMap(({ tx, result }) =>
        result.issues.map((issue) => ({
          tx,
          issue,
          readiness: result.readiness,
        }))
      )
      .slice(0, 5);

    return {
      items,
      totalInvoiceValue,
      readyInvoiceValue,
      reviewCount,
      totalDiscrepancies,
      pendingAcceptances,
      chartData,
      priorityIssues,
    };
  }, [transactions]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#F5F2E9] tracking-tight">
            Financial Operations Overview
          </h1>
          <p className="text-xs sm:text-sm text-[#9FA4AC] mt-1">
            Live metrics calculated dynamically across {transactions.length} workspace transactions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={onStartGuidedDemo}
            className="border border-[#D4AF37]/50 text-[#E9D6A0] hover:bg-[#D4AF37]/10 text-xs font-medium px-3.5 py-2 rounded-[4px] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" />
            Start Guided Demo
          </button>
          <button
            onClick={onOpenNewTransaction}
            className="border border-white/15 text-[#F5F2E9] hover:border-white/30 text-xs font-medium px-3.5 py-2 rounded-[4px] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            New Transaction
          </button>
          <button
            onClick={() => onNavigate('verification')}
            className="gold-gradient text-[#101318] font-semibold text-xs px-4 py-2 rounded-[4px] inline-flex items-center gap-1.5 hover:brightness-105 transition-all cursor-pointer"
          >
            <FileSearch className="w-3.5 h-3.5" />
            Verify Active Invoice
          </button>
        </div>
      </div>

      {/* 5 Dynamic KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <div className="bg-[#191D23] border border-white/10 rounded-[6px] p-4">
          <div className="flex items-center justify-between text-xs text-[#9FA4AC]">
            <span>Total Invoice Value</span>
            <IndianRupee className="w-3.5 h-3.5 text-[#C5A572]" />
          </div>
          <p className="text-2xl font-semibold text-[#F5F2E9] font-mono mt-2.5">
            {formatINR(computed.totalInvoiceValue)}
          </p>
          <p className="text-[11px] text-[#7E848E] mt-1">{transactions.length} active records</p>
        </div>

        <div className="bg-[#191D23] border border-white/10 rounded-[6px] p-4">
          <div className="flex items-center justify-between text-xs text-[#9FA4AC]">
            <span>Payment-Ready Value</span>
            <CheckCircle2 className="w-3.5 h-3.5 text-[#3FA672]" />
          </div>
          <p className="text-2xl font-semibold text-[#3FA672] font-mono mt-2.5">
            {formatINR(computed.readyInvoiceValue)}
          </p>
          <p className="text-[11px] text-[#7E848E] mt-1">
            {computed.totalInvoiceValue > 0
              ? `${Math.round((computed.readyInvoiceValue / computed.totalInvoiceValue) * 100)}% of portfolio`
              : '0%'}
          </p>
        </div>

        <div className="bg-[#191D23] border border-white/10 rounded-[6px] p-4">
          <div className="flex items-center justify-between text-xs text-[#9FA4AC]">
            <span>Requiring Review</span>
            <Clock className="w-3.5 h-3.5 text-[#D4AF37]" />
          </div>
          <p className="text-2xl font-semibold text-[#D4AF37] font-mono mt-2.5">
            {computed.reviewCount}
          </p>
          <p className="text-[11px] text-[#7E848E] mt-1">Not yet ready for submission</p>
        </div>

        <div className="bg-[#191D23] border border-white/10 rounded-[6px] p-4">
          <div className="flex items-center justify-between text-xs text-[#9FA4AC]">
            <span>Detected Discrepancies</span>
            <AlertTriangle className="w-3.5 h-3.5 text-[#E4BD65]" />
          </div>
          <p className="text-2xl font-semibold text-[#E4BD65] font-mono mt-2.5">
            {computed.totalDiscrepancies}
          </p>
          <p className="text-[11px] text-[#7E848E] mt-1">Rule-based open flags</p>
        </div>

        <div className="bg-[#191D23] border border-white/10 rounded-[6px] p-4">
          <div className="flex items-center justify-between text-xs text-[#9FA4AC]">
            <span>Pending Confirmations</span>
            <Clock className="w-3.5 h-3.5 text-[#C5A572]" />
          </div>
          <p className="text-2xl font-semibold text-[#F5F2E9] font-mono mt-2.5">
            {computed.pendingAcceptances}
          </p>
          <p className="text-[11px] text-[#7E848E] mt-1">Awaiting delivery sign-off</p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Invoice Readiness Distribution */}
        <div className="lg:col-span-5 bg-[#191D23] border border-white/10 rounded-[6px] p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-[#F5F2E9]">
                Invoice Readiness Distribution
              </h2>
              <p className="text-xs text-[#8E939B]">Transaction count by readiness status</p>
            </div>
          </div>
          <div className="h-52 flex items-center">
            <div className="w-1/2 h-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={computed.chartData}
                    dataKey="count"
                    nameKey="name"
                    innerRadius={45}
                    outerRadius={72}
                    paddingAngle={3}
                  >
                    {computed.chartData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} stroke="none" />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#101318',
                      borderColor: '#353A41',
                      borderRadius: '4px',
                      fontSize: '12px',
                      color: '#F5F2E9',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="w-1/2 space-y-2.5 pl-2">
              {computed.chartData.map((d) => (
                <div key={d.name} className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2 text-[#C7C9CE]">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: d.color }}
                    />
                    <span className="truncate">{d.shortName}</span>
                  </span>
                  <span className="font-mono font-semibold text-[#F5F2E9]">{d.count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Transaction Value by Status */}
        <div className="lg:col-span-7 bg-[#191D23] border border-white/10 rounded-[6px] p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-[#F5F2E9]">
                Transaction Value by Status (INR)
              </h2>
              <p className="text-xs text-[#8E939B]">
                Live invoice exposure grouped by verification outcome
              </p>
            </div>
          </div>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={computed.chartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <XAxis
                  dataKey="shortName"
                  stroke="#8E939B"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke="#8E939B"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => `₹${Math.round(Number(v) / 1000)}k`}
                />
                <Tooltip
                  formatter={(value) => [formatINR(Number(value)), 'Invoice Value']}
                  contentStyle={{
                    backgroundColor: '#101318',
                    borderColor: '#353A41',
                    borderRadius: '4px',
                    fontSize: '12px',
                    color: '#F5F2E9',
                  }}
                />
                <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                  {computed.chartData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Row: Recent Transactions & Priority Issues */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Recent Transactions */}
        <div className="lg:col-span-7 paper-texture text-[#101318] rounded-[6px] border border-[#D7D3C8] p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-[#101318]">Recent Transactions</h2>
            <button
              onClick={() => onNavigate('transactions')}
              className="text-xs font-semibold text-[#8E6B23] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              View all ({transactions.length})
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[480px]">
              <thead>
                <tr className="border-b border-[#D7D3C8] text-[10px] uppercase tracking-wider text-[#646970]">
                  <th className="py-2 pr-3 font-semibold">Invoice</th>
                  <th className="py-2 px-3 font-semibold">Buyer</th>
                  <th className="py-2 px-3 font-semibold">Amount</th>
                  <th className="py-2 pl-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3DFD4] text-xs">
                {computed.items.slice(0, 6).map(({ tx, result }) => (
                  <tr
                    key={tx.id}
                    onClick={() => onSelectTx(tx.id, 'verification')}
                    className={`cursor-pointer transition-colors ${
                      tx.id === activeTxId ? 'bg-[#E9E3D3]/70' : 'hover:bg-white/70'
                    }`}
                  >
                    <td className="py-3 pr-3 font-mono font-semibold text-[#101318]">
                      {tx.invRef}
                    </td>
                    <td className="py-3 px-3 text-[#42474E] truncate max-w-[180px]">
                      {tx.buyerName}
                    </td>
                    <td className="py-3 px-3 font-mono font-semibold text-[#101318]">
                      {formatINR(tx.invoiceAmount)}
                    </td>
                    <td className="py-3 pl-3">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded text-[10px] font-semibold ${
                          result.readiness === 'Ready for Submission'
                            ? 'bg-[#28734E]/15 text-[#28734E]'
                            : result.readiness === 'Missing Documents'
                              ? 'bg-[#A63A3A]/15 text-[#A63A3A]'
                              : 'bg-[#97691D]/15 text-[#97691D]'
                        }`}
                      >
                        {result.readiness}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Priority Issues Requiring Attention */}
        <div className="lg:col-span-5 bg-[#191D23] border border-white/10 rounded-[6px] p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-[#F5F2E9]">
                Priority Issues Requiring Attention
              </h2>
              <button
                onClick={() => onNavigate('discrepancies')}
                className="text-xs text-[#D4AF37] hover:underline cursor-pointer"
              >
                Discrepancy Center →
              </button>
            </div>

            {computed.priorityIssues.length === 0 ? (
              <div className="py-8 text-center text-xs text-[#9FA4AC]">
                All workspace transactions have passed verification.
              </div>
            ) : (
              <div className="space-y-2.5">
                {computed.priorityIssues.map(({ tx, issue }) => (
                  <button
                    key={issue.id}
                    onClick={() => onSelectTx(tx.id, 'discrepancies')}
                    className="w-full text-left bg-[#101318] border border-white/10 hover:border-[#D4AF37]/50 rounded-[4px] p-3 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#E4BD65]">
                        {issue.issueType}
                      </span>
                      <span className="font-mono text-[11px] text-[#9FA4AC]">
                        {tx.invRef}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#B4B6B9] mt-1">
                      Expected: {issue.expectedValue} · Actual: {issue.actualValue}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
