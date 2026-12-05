"use client";

import { useEffect, useState } from "react";
import { formatPHP } from "@/lib/formatters";
import {
  Landmark,
  Wallet,
  CreditCard,
  Plus,
  Loader2,
  AlertCircle,
  X,
  TrendingUp,
  ShieldCheck,
} from "lucide-react";
import { api } from "@/lib/api-client";

interface Account {
  id: string;
  name: string;
  type: "BANK" | "CASH" | "EWALLET" | "CREDIT_CARD";
  currency: string;
  balance: number;
  initialBalance: number;
  institution?: string | null;
  accountNumber?: string | null;
  isActive: boolean;
  createdAt: string;
  _count?: {
    transactionsFrom: number;
    transactionsTo: number;
  };
}

export default function AccountsPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [summary, setSummary] = useState<any>({ totalAccounts: 0, totalLiquidity: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal
  const [showModal, setShowModal] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    type: "BANK" as const,
    currency: "PHP",
    initialBalance: "0",
    institution: "",
    accountNumber: "",
  });

  const fetchAccounts = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await api.get<any>("/api/v1/accounts");
      setAccounts(res?.accounts || res || []);
      if (res?.summary) {
        setSummary(res.summary);
      }
    } catch (err: any) {
      setError(err.message || "Failed to load accounts");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAccounts();
  }, []);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    setIsSubmitting(true);

    try {
      await api.post("/api/v1/accounts", {
        name: formData.name.trim(),
        type: formData.type,
        currency: formData.currency,
        initialBalance: parseFloat(formData.initialBalance) || 0,
        institution: formData.institution.trim() || undefined,
        accountNumber: formData.accountNumber.trim() || undefined,
      });

      setShowModal(false);
      setFormData({
        name: "",
        type: "BANK",
        currency: "PHP",
        initialBalance: "0",
        institution: "",
        accountNumber: "",
      });
      fetchAccounts();
    } catch (err: any) {
      setModalError(err.message || "Failed to create account");
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatCurrency = (val: number) => formatPHP(val);

  const getAccountIcon = (type: string) => {
    switch (type) {
      case "CREDIT_CARD":
        return <CreditCard className="w-5 h-5 text-rose-400" />;
      case "EWALLET":
        return <Wallet className="w-5 h-5 text-purple-400" />;
      default:
        return <Landmark className="w-5 h-5 text-emerald-400" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Financial Accounts</h1>
          <p className="text-sm text-slate-400">
            Treasury depository accounts, operating checking, and debt facilities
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
          <span>Add Account</span>
        </button>
      </div>

      {/* Portfolio Summary Card */}
      <div className="p-6 bg-slate-900 border border-slate-800 rounded-2xl flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs uppercase font-semibold text-slate-400 tracking-wider">
            Total Net Liquidity
          </span>
          <div className="text-3xl font-extrabold text-white mt-1">
            {formatCurrency(summary.totalLiquidity || 0)}
          </div>
          <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>Bank & E-Wallets minus Credit liabilities (Server-computed)</span>
          </p>
        </div>
        <div className="flex items-center gap-6">
          <div className="text-right">
            <div className="text-xs text-slate-400">Active Accounts</div>
            <div className="text-xl font-bold text-slate-100">{accounts.length}</div>
          </div>
        </div>
      </div>

      {/* Accounts Grid */}
      {isLoading ? (
        <div className="p-16 flex flex-col items-center justify-center text-slate-400 gap-3">
          <Loader2 className="w-6 h-6 animate-spin text-emerald-500" />
          <span className="text-xs">Loading financial accounts...</span>
        </div>
      ) : error ? (
        <div className="p-6 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-2xl text-center text-sm">
          {error}
        </div>
      ) : !Array.isArray(accounts) || accounts.length === 0 ? (
        <div className="p-12 border border-dashed border-slate-800 rounded-2xl text-center bg-slate-900/40">
          <Wallet className="w-10 h-10 text-slate-600 mx-auto mb-3" />
          <h3 className="text-sm font-semibold text-slate-200">No financial accounts yet</h3>
          <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto mb-5">
            Add your bank checking, high-yield savings, credit card, or e-wallet account to begin dynamic tracking.
          </p>
          <button
            onClick={() => {
              setModalError(null);
              setShowModal(true);
            }}
            className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs rounded-lg transition-colors inline-flex items-center gap-2 cursor-pointer shadow-lg shadow-emerald-500/10"
          >
            <Plus className="w-4 h-4" />
            <span>Create First Account</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {accounts.map((acc) => {
            const isCredit = acc.type === "CREDIT_CARD";
            return (
              <div
                key={acc.id}
                className="p-5 bg-slate-900 border border-slate-800 rounded-2xl flex flex-col justify-between hover:border-slate-700 transition-colors relative"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="p-2.5 bg-slate-950 rounded-xl border border-slate-800/80">
                      {getAccountIcon(acc.type)}
                    </div>
                    <span
                      className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full ${
                        isCredit
                          ? "bg-rose-500/10 text-rose-400"
                          : "bg-emerald-500/10 text-emerald-400"
                      }`}
                    >
                      {acc.type.replace("_", " ")}
                    </span>
                  </div>

                  <h3 className="font-semibold text-slate-100 text-sm">{acc.name}</h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {acc.institution || "Direct Account"}{" "}
                    {acc.accountNumber ? `• ${acc.accountNumber}` : ""}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-800/80 flex items-end justify-between">
                  <div>
                    <span className="text-[11px] text-slate-400">Current Balance</span>
                    <div
                      className={`text-xl font-bold ${
                        isCredit ? "text-rose-400" : "text-white"
                      }`}
                    >
                      {formatCurrency(Number(acc.balance))}
                    </div>
                  </div>
                  <div className="text-[10px] text-slate-400 text-right">
                    {acc._count?.transactionsFrom || 0} Entries
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Account Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-6 shadow-2xl relative">
            <button
              onClick={() => setShowModal(false)}
              className="absolute top-5 right-5 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-bold text-white mb-1">Create Account</h3>
            <p className="text-xs text-slate-400 mb-5">
              Add a new cash depository or credit card liability account
            </p>

            {modalError && (
              <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{modalError}</span>
              </div>
            )}

            <form onSubmit={handleCreateSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-400 mb-1 font-medium">Account Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Chase Operating Checking"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Account Type *</label>
                  <select
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="BANK">Bank Depository</option>
                    <option value="CASH">Cash Reserve</option>
                    <option value="EWALLET">E-Wallet / Stripe</option>
                    <option value="CREDIT_CARD">Credit Card</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Currency</label>
                  <input
                    type="text"
                    value={formData.currency}
                    onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500 uppercase"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-medium">Opening Balance (₱)</label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.initialBalance}
                  onChange={(e) => setFormData({ ...formData, initialBalance: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500 font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Financial Institution</label>
                  <input
                    type="text"
                    placeholder="e.g. JPMorgan Chase"
                    value={formData.institution}
                    onChange={(e) => setFormData({ ...formData, institution: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Account Identifier</label>
                  <input
                    type="text"
                    placeholder="e.g. •••• 4821"
                    value={formData.accountNumber}
                    onChange={(e) => setFormData({ ...formData, accountNumber: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500 font-mono"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full mt-3 py-2.5 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-emerald-500/10"
              >
                {isSubmitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <span>Create Account</span>
                )}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
