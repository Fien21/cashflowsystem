"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatPHP, formatCompactPHP } from "@/lib/formatters";
import {
  TrendingUp,
  TrendingDown,
  Flame,
  Clock,
  ArrowUpRight,
  ArrowDownRight,
  ArrowRight,
  PlusCircle,
  FileSpreadsheet,
  AlertTriangle,
  Loader2,
  RefreshCw,
  Wallet,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { api } from "@/lib/api-client";

interface SummaryData {
  totalCashPosition: number;
  currentMonthInflow: number;
  currentMonthOutflow: number;
  currentMonthNet: number;
  monthlyBurnRate: number;
  runwayMonths: number | null;
  totalReceivablesPending: number;
  totalPayablesPending: number;
  historicalTrend: {
    month: string;
    inflow: number;
    outflow: number;
    net: number;
  }[];
  expenseCategoryBreakdown: {
    name: string;
    color: string;
    amount: number;
    percentage: number;
  }[];
  recentTransactions: any[];
}

export default function DashboardOverviewPage() {
  const [data, setData] = useState<SummaryData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchSummary = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await api.get<SummaryData>("/api/v1/analytics/summary");
      setData(res);
    } catch (err: any) {
      setError(err.message || "Failed to load financial summary");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSummary();
  }, []);

  const formatCurrency = (amount: number) => formatPHP(amount);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
        <p className="text-sm text-slate-400">Loading server-computed analytics...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-6 bg-rose-500/10 border border-rose-500/20 rounded-2xl text-rose-400">
        <div className="flex items-center space-x-3 mb-2">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <h3 className="font-semibold text-base">Failed to load analytics</h3>
        </div>
        <p className="text-sm text-slate-400 mb-4">{error}</p>
        <button
          onClick={fetchSummary}
          className="px-4 py-2 bg-rose-500 text-white rounded-lg text-sm font-medium hover:bg-rose-600 transition-colors"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-100 tracking-tight">
            Financial Health Overview
          </h1>
          <p className="text-sm text-slate-400">
            Real-time server aggregated metrics, runway forecasts, and double-entry ledger summaries
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={fetchSummary}
            className="flex items-center gap-2 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium rounded-lg border border-slate-700 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Sync</span>
          </button>
          <Link
            href="/dashboard/transactions?action=new"
            className="flex items-center gap-2 px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-semibold rounded-lg shadow-lg shadow-emerald-500/20 transition-colors"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Record Transaction</span>
          </Link>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Cash Position */}
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 relative overflow-hidden">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">
              Total Liquidity
            </span>
            <div className="p-2 bg-emerald-500/10 rounded-lg text-emerald-400 font-bold text-sm">
              ₱
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-100">
            {formatCurrency(data.totalCashPosition)}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Net cash across bank & e-wallets
          </p>
        </div>

        {/* Net Monthly Cashflow */}
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">
              Month Net Cashflow
            </span>
            <div
              className={`p-2 rounded-lg ${
                data.currentMonthNet >= 0
                  ? "bg-emerald-500/10 text-emerald-400"
                  : "bg-rose-500/10 text-rose-400"
              }`}
            >
              {data.currentMonthNet >= 0 ? (
                <ArrowUpRight className="w-4 h-4" />
              ) : (
                <ArrowDownRight className="w-4 h-4" />
              )}
            </div>
          </div>
          <div
            className={`text-2xl font-bold ${
              data.currentMonthNet >= 0 ? "text-emerald-400" : "text-rose-400"
            }`}
          >
            {data.currentMonthNet >= 0 ? "+" : ""}
            {formatCurrency(data.currentMonthNet)}
          </div>
          <div className="flex items-center gap-3 text-xs text-slate-400 mt-1">
            <span className="text-emerald-400">
              +{formatCurrency(data.currentMonthInflow)}
            </span>
            <span>•</span>
            <span className="text-rose-400">
              -{formatCurrency(data.currentMonthOutflow)}
            </span>
          </div>
        </div>

        {/* Monthly Burn Rate */}
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">
              Monthly Burn Rate
            </span>
            <div className="p-2 bg-amber-500/10 rounded-lg text-amber-400">
              <Flame className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-100">
            {formatCurrency(data.monthlyBurnRate)}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Avg monthly operational outflow
          </p>
        </div>

        {/* Cash Runway */}
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">
              Estimated Runway
            </span>
            <div className="p-2 bg-blue-500/10 rounded-lg text-blue-400">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-100">
            {data.runwayMonths !== null ? `${data.runwayMonths} mos` : "Self-Sustaining"}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {data.runwayMonths !== null && data.runwayMonths < 6 ? (
              <span className="text-amber-400 font-medium">⚠️ Sub-6 month capital window</span>
            ) : (
              "Calculated at current burn pace"
            )}
          </p>
        </div>
      </div>

      {/* AR / AP Quick Bar */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800/80 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-lg bg-emerald-500/10 text-emerald-400">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-400">
                Accounts Receivable (Pending Inflows)
              </p>
              <p className="text-lg font-bold text-slate-100">
                {formatCurrency(data.totalReceivablesPending)}
              </p>
            </div>
          </div>
          <Link
            href="/dashboard/invoices-bills"
            className="text-xs text-emerald-400 hover:text-emerald-300 font-medium flex items-center gap-1"
          >
            <span>Manage AR</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800/80 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-lg bg-rose-500/10 text-rose-400">
              <TrendingDown className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-400">
                Accounts Payable (Pending Outflows)
              </p>
              <p className="text-lg font-bold text-slate-100">
                {formatCurrency(data.totalPayablesPending)}
              </p>
            </div>
          </div>
          <Link
            href="/dashboard/invoices-bills"
            className="text-xs text-rose-400 hover:text-rose-300 font-medium flex items-center gap-1"
          >
            <span>Manage AP</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Cashflow Trend Bar Chart (2 cols) */}
        <div className="lg:col-span-2 p-6 rounded-2xl bg-slate-900 border border-slate-800">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-base font-semibold text-slate-100">
                Historical Cashflow Trajectory
              </h2>
              <p className="text-xs text-slate-400">
                Monthly Inflows vs Outflows vs Net Cash Generated
              </p>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.historicalTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <XAxis dataKey="month" stroke="#64748b" fontSize={12} tickLine={false} />
                <YAxis
                  stroke="#64748b"
                  fontSize={12}
                  tickLine={false}
                  tickFormatter={(val) => formatCompactPHP(Number(val))}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0f172a",
                    borderColor: "#334155",
                    borderRadius: "0.75rem",
                    color: "#f8fafc",
                  }}
                  formatter={(val: any) => [formatCurrency(Number(val)), ""]}
                />
                <Legend
                  wrapperStyle={{ fontSize: 12, paddingTop: 10 }}
                  formatter={(value) => <span className="text-slate-300 capitalize">{value}</span>}
                />
                <Bar dataKey="inflow" name="Inflows" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="outflow" name="Outflows" fill="#ef4444" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Expense Category Breakdown Donut (1 col) */}
        <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-100">
              Top Expense Allocations
            </h2>
            <p className="text-xs text-slate-400 mb-4">
              Current month spending distribution
            </p>

            <div className="h-52 w-full">
              {data.expenseCategoryBreakdown.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.expenseCategoryBreakdown}
                      dataKey="amount"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={75}
                      paddingAngle={4}
                    >
                      {data.expenseCategoryBreakdown.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#0f172a",
                        borderColor: "#334155",
                        borderRadius: "0.75rem",
                      }}
                      formatter={(val: any) => [formatCurrency(Number(val)), ""]}
                    />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-xs text-slate-500">
                  No posted expenses this month
                </div>
              )}
            </div>
          </div>

          <div className="space-y-2 mt-4 max-h-36 overflow-y-auto pr-1">
            {data.expenseCategoryBreakdown.slice(0, 4).map((cat) => (
              <div key={cat.name} className="flex items-center justify-between text-xs">
                <div className="flex items-center space-x-2 truncate">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: cat.color }}
                  />
                  <span className="text-slate-300 truncate">{cat.name}</span>
                </div>
                <div className="text-right shrink-0">
                  <span className="font-semibold text-slate-200">
                    {formatCurrency(cat.amount)}
                  </span>{" "}
                  <span className="text-slate-500">({cat.percentage}%)</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Ledger Entries Table */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-100">
              Recent Transactions
            </h2>
            <p className="text-xs text-slate-400">
              Latest atomic double-entry records
            </p>
          </div>
          <Link
            href="/dashboard/transactions"
            className="text-xs text-emerald-400 hover:text-emerald-300 font-medium flex items-center gap-1"
          >
            <span>View All</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                <th className="pb-3">Date</th>
                <th className="pb-3">Description</th>
                <th className="pb-3">Category</th>
                <th className="pb-3">Account</th>
                <th className="pb-3 text-right">Amount</th>
                <th className="pb-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {data.recentTransactions && data.recentTransactions.length > 0 ? (
                data.recentTransactions.map((tx: any) => {
                  const isPositive = tx.type === "INFLOW";
                  return (
                    <tr key={tx.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-3 text-xs text-slate-400">
                        {new Date(tx.date).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </td>
                      <td className="py-3">
                        <p className="font-medium text-slate-200 truncate max-w-xs">
                          {tx.description}
                        </p>
                        {tx.payeeOrPayer && (
                          <p className="text-xs text-slate-500">{tx.payeeOrPayer}</p>
                        )}
                      </td>
                      <td className="py-3">
                        <span
                          className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium"
                          style={{
                            backgroundColor: `${tx.category?.color || "#64748b"}20`,
                            color: tx.category?.color || "#94a3b8",
                          }}
                        >
                          {tx.category?.name || "General"}
                        </span>
                      </td>
                      <td className="py-3 text-xs text-slate-300">
                        {tx.account?.name || "Primary"}
                      </td>
                      <td
                        className={`py-3 text-right font-semibold ${
                          isPositive ? "text-emerald-400" : "text-slate-200"
                        }`}
                      >
                        {isPositive ? "+" : "-"}
                        {formatCurrency(tx.amount)}
                      </td>
                      <td className="py-3 text-right">
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-500/10 text-emerald-400">
                          {tx.status}
                        </span>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="py-12 text-center">
                    <p className="text-slate-400 font-medium text-xs">No transactions recorded yet.</p>
                    <p className="text-slate-500 text-[11px] mt-0.5">Click &apos;Record Transaction&apos; above or import a statement to create your first dynamic ledger entry.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
