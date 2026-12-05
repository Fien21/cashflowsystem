"use client";

import { useEffect, useState } from "react";
import { formatPHP } from "@/lib/formatters";
import {
  PieChart,
  Plus,
  AlertTriangle,
  AlertCircle,
  Loader2,
  CheckCircle2,
  X,
  TrendingDown,
  DollarSign,
  ShieldCheck,
} from "lucide-react";
import { api } from "@/lib/api-client";

interface BudgetStatus {
  id: string;
  categoryId: string;
  categoryName: string;
  categoryColor: string | null;
  period: string;
  startDate: string;
  endDate: string;
  budgetAmount: number;
  actualSpend: number;
  remaining: number;
  percentageUsed: number;
  isOverBudget: boolean;
  variance: number;
}

interface BudgetResponse {
  budgets: BudgetStatus[];
  totalBudget: number;
  totalActualSpend: number;
}

export default function BudgetsPage() {
  const [data, setData] = useState<BudgetResponse | null>(null);
  const [categories, setCategories] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal
  const [showModal, setShowModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    categoryId: "",
    amount: "",
    period: "MONTHLY" as const,
    startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1)
      .toISOString()
      .split("T")[0],
    endDate: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0)
      .toISOString()
      .split("T")[0],
  });

  const fetchBudgets = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [res, catRes] = await Promise.all([
        api.get<BudgetResponse>("/api/v1/budgets"),
        api.get<any[]>("/api/v1/categories"),
      ]);

      setData(res);
      setCategories(catRes?.filter((c) => c.type === "EXPENSE") || []);

      if (catRes?.[0] && !formData.categoryId) {
        setFormData((prev) => ({ ...prev, categoryId: catRes[0].id }));
      }
    } catch (err: any) {
      setError(err.message || "Failed to load budget data");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchBudgets();
  }, []);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    setIsSubmitting(true);

    try {
      await api.post("/api/v1/budgets", {
        categoryId: formData.categoryId,
        amount: parseFloat(formData.amount),
        period: formData.period,
        startDate: new Date(formData.startDate),
        endDate: new Date(formData.endDate),
      });

      setShowModal(false);
      setFormData((prev) => ({ ...prev, amount: "" }));
      fetchBudgets();
    } catch (err: any) {
      setModalError(err.message || "Failed to establish budget");
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatCurrency = (val: number) => formatPHP(val);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Category Budgets</h1>
          <p className="text-sm text-slate-400">
            Server-aggregated expense limits vs. actual double-entry spend
          </p>
        </div>
        <button
          onClick={() => {
            setModalError(null);
            setShowModal(true);
          }}
          className="flex items-center gap-2 px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold rounded-xl text-xs shadow-lg shadow-emerald-500/10 transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Budget Limit</span>
        </button>
      </div>

      {/* Aggregate Spend Bar */}
      {data && (
        <div className="p-6 bg-slate-900 border border-slate-800 rounded-2xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
            <div>
              <span className="text-xs uppercase font-semibold text-slate-400 tracking-wider">
                Monthly Spending Capacity
              </span>
              <div className="text-2xl font-bold text-white mt-1">
                {formatCurrency(data.totalActualSpend)}{" "}
                <span className="text-slate-500 text-base font-normal">
                  / {formatCurrency(data.totalBudget)}
                </span>
              </div>
            </div>
            <div className="text-sm">
              <span className="text-slate-400">Total Buffer Remaining: </span>
              <span
                className={`font-bold ${
                  data.totalBudget - data.totalActualSpend >= 0
                    ? "text-emerald-400"
                    : "text-rose-400"
                }`}
              >
                {formatCurrency(data.totalBudget - data.totalActualSpend)}
              </span>
            </div>
          </div>

          {/* Master Progress */}
          <div className="w-full bg-slate-950 h-3 rounded-full overflow-hidden border border-slate-800">
            <div
              className={`h-full transition-all duration-500 ${
                data.totalActualSpend > data.totalBudget ? "bg-rose-500" : "bg-emerald-500"
              }`}
              style={{
                width: `${Math.min(
                  100,
                  data.totalBudget > 0 ? (data.totalActualSpend / data.totalBudget) * 100 : 0
                )}%`,
              }}
            />
          </div>
        </div>
      )}

      {/* Budgets Grid */}
      {isLoading ? (
        <div className="p-16 flex flex-col items-center justify-center text-slate-400 gap-3">
          <Loader2 className="w-6 h-6 animate-spin text-emerald-500" />
          <span className="text-xs">Aggregating actual spend vs budget limits...</span>
        </div>
      ) : error ? (
        <div className="p-6 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-2xl text-center text-sm">
          {error}
        </div>
      ) : data?.budgets?.length === 0 ? (
        <div className="p-12 text-center text-slate-400 text-sm">
          No active budgets established for this cycle. Click "New Budget Limit" above.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {(Array.isArray(data?.budgets) ? data.budgets : []).map((b) => (
            <div
              key={b.id}
              className="p-5 bg-slate-900 border border-slate-800 rounded-2xl flex flex-col justify-between hover:border-slate-700 transition-colors"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-2">
                    <span
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: b.categoryColor || "#64748b" }}
                    />
                    <h3 className="font-semibold text-slate-100 text-sm">{b.categoryName}</h3>
                  </div>
                  <span
                    className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full ${
                      b.isOverBudget
                        ? "bg-rose-500/10 text-rose-400 border border-rose-500/20 animate-pulse"
                        : "bg-emerald-500/10 text-emerald-400"
                    }`}
                  >
                    {b.isOverBudget ? "Over Budget" : `${b.percentageUsed}% Used`}
                  </span>
                </div>

                <div className="my-4">
                  <div className="flex justify-between items-baseline mb-1 text-xs">
                    <span className="text-slate-400">Actual Outflow:</span>
                    <span className="font-bold text-white text-base">
                      {formatCurrency(b.actualSpend)}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs text-slate-500">
                    <span>Target Cap:</span>
                    <span>{formatCurrency(b.budgetAmount)}</span>
                  </div>

                  {/* Progress Bar */}
                  <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden mt-3 border border-slate-800">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        b.isOverBudget ? "bg-rose-500" : "bg-emerald-500"
                      }`}
                      style={{ width: `${Math.min(100, b.percentageUsed)}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs">
                <span className="text-slate-400">Remaining Cushion:</span>
                <span
                  className={`font-semibold ${b.remaining < 0 ? "text-rose-400" : "text-slate-200"}`}
                >
                  {formatCurrency(b.remaining)}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* CREATE BUDGET MODAL */}
      {showModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-6 shadow-2xl relative">
            <button
              onClick={() => setShowModal(false)}
              className="absolute top-5 right-5 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-bold text-white mb-1">Set Expense Budget</h3>
            <p className="text-xs text-slate-400 mb-5">
              Backend evaluates actual posted transactions against this ceiling
            </p>

            {modalError && (
              <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{modalError}</span>
              </div>
            )}

            <form onSubmit={handleCreateSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-400 mb-1 font-medium">Expense Category *</label>
                <select
                  value={formData.categoryId}
                  onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
                  required
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-medium">Budget Limit (₱) *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  placeholder="e.g. 5000.00"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500 font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Cycle Period</label>
                  <select
                    value={formData.period}
                    onChange={(e) => setFormData({ ...formData, period: e.target.value as any })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="MONTHLY">Monthly</option>
                    <option value="QUARTERLY">Quarterly</option>
                    <option value="ANNUALLY">Annually</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Start Date</label>
                  <input
                    type="date"
                    required
                    value={formData.startDate}
                    onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full mt-2 py-2.5 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-emerald-500/10"
              >
                {isSubmitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <span>Save Budget Constraint</span>
                )}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
