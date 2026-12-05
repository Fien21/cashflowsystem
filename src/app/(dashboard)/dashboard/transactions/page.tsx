"use client";

import { useEffect, useState } from "react";
import { formatPHP } from "@/lib/formatters";
import {
  Plus,
  Download,
  Upload,
  Search,
  Filter,
  Trash2,
  AlertCircle,
  Loader2,
  RefreshCw,
  X,
  CheckCircle2,
} from "lucide-react";
import { api } from "@/lib/api-client";

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<any[]>([]);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [accountFilter, setAccountFilter] = useState("");

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    accountId: "",
    destinationAccountId: "",
    categoryId: "",
    type: "OUTFLOW",
    amount: "",
    fee: "0",
    date: new Date().toISOString().split("T")[0],
    description: "",
    payeeOrPayer: "",
    reference: "",
  });

  // Import State
  const [importAccountId, setImportAccountId] = useState("");
  const [csvText, setCsvText] = useState("");
  const [importResult, setImportResult] = useState<any | null>(null);

  const fetchData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const query = new URLSearchParams();
      if (search) query.set("search", search);
      if (typeFilter) query.set("type", typeFilter);
      if (accountFilter) query.set("accountId", accountFilter);

      const [txRes, accRes, catRes] = await Promise.all([
        api.get<any>(`/api/v1/transactions?${query.toString()}`),
        api.get<any>("/api/v1/accounts"),
        api.get<any>("/api/v1/categories"),
      ]);

      const txList = Array.isArray(txRes)
        ? txRes
        : Array.isArray(txRes?.transactions)
        ? txRes.transactions
        : [];

      const accList = Array.isArray(accRes)
        ? accRes
        : Array.isArray(accRes?.accounts)
        ? accRes.accounts
        : [];

      const catList = Array.isArray(catRes)
        ? catRes
        : Array.isArray(catRes?.categories)
        ? catRes.categories
        : [];

      setTransactions(txList);
      setAccounts(accList);
      setCategories(catList);

      if (accList?.[0] && !formData.accountId) {
        setFormData((prev) => ({ ...prev, accountId: accList[0].id }));
        setImportAccountId(accList[0].id);
      }
    } catch (err: any) {
      setError(err.message || "Failed to load transactions data");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [typeFilter, accountFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchData();
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    setIsSubmitting(true);

    try {
      const payload: any = {
        accountId: formData.accountId,
        type: formData.type,
        amount: parseFloat(formData.amount),
        fee: parseFloat(formData.fee) || 0,
        date: new Date(formData.date),
        description: formData.description.trim(),
        payeeOrPayer: formData.payeeOrPayer.trim() || undefined,
        reference: formData.reference.trim() || undefined,
      };

      if (formData.type === "TRANSFER") {
        payload.destinationAccountId = formData.destinationAccountId;
      } else {
        payload.categoryId = formData.categoryId || undefined;
      }

      await api.post("/api/v1/transactions", payload);
      setShowCreateModal(false);
      setFormData({
        accountId: accounts[0]?.id || "",
        destinationAccountId: "",
        categoryId: "",
        type: "OUTFLOW",
        amount: "",
        fee: "0",
        date: new Date().toISOString().split("T")[0],
        description: "",
        payeeOrPayer: "",
        reference: "",
      });
      fetchData();
    } catch (err: any) {
      setModalError(err.message || "Failed to record transaction.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleImportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    setIsSubmitting(true);
    setImportResult(null);

    try {
      const res = await api.post<any>("/api/v1/transactions/import-csv", {
        accountId: importAccountId,
        csvData: csvText,
      });
      setImportResult(res);
      setCsvText("");
      fetchData();
    } catch (err: any) {
      setModalError(err.message || "Failed to import CSV.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to void and delete this transaction? Balance impact will be reverted atomically.")) {
      return;
    }
    try {
      await api.delete(`/api/v1/transactions/${id}`);
      fetchData();
    } catch (err: any) {
      alert(err.message || "Failed to delete transaction");
    }
  };

  const formatCurrency = (val: number) => formatPHP(val);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Ledger Transactions</h1>
          <p className="text-sm text-slate-400">
            Double-entry atomic ledger logs with server-managed balance sync
          </p>
        </div>
        <div className="flex items-center gap-2">
          <a
            href="/api/v1/reports/export-csv"
            className="flex items-center gap-2 px-3.5 py-2 bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-300 rounded-xl text-xs font-medium transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </a>
          <button
            onClick={() => {
              setModalError(null);
              setImportResult(null);
              setShowImportModal(true);
            }}
            className="flex items-center gap-2 px-3.5 py-2 bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-300 rounded-xl text-xs font-medium transition-colors"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import CSV</span>
          </button>
          <button
            onClick={() => {
              setModalError(null);
              setShowCreateModal(true);
            }}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold rounded-xl text-xs shadow-lg shadow-emerald-500/10 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>New Transaction</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl flex flex-wrap items-center justify-between gap-3">
        <form onSubmit={handleSearchSubmit} className="flex-1 min-w-[240px] relative">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search descriptions, payees, or references..."
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
          />
        </form>

        <div className="flex items-center gap-2">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-300 focus:outline-none focus:border-emerald-500"
          >
            <option value="">All Flow Types</option>
            <option value="INFLOW">Inflows (Money In)</option>
            <option value="OUTFLOW">Outflows (Money Out)</option>
            <option value="TRANSFER">Internal Transfers</option>
          </select>

          <select
            value={accountFilter}
            onChange={(e) => setAccountFilter(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-300 focus:outline-none focus:border-emerald-500"
          >
            <option value="">All Accounts</option>
            {accounts.map((acc) => (
              <option key={acc.id} value={acc.id}>
                {acc.name}
              </option>
            ))}
          </select>

          <button
            onClick={fetchData}
            title="Refresh"
            className="p-2 bg-slate-950 border border-slate-800 text-slate-400 hover:text-white rounded-xl transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        {isLoading ? (
          <div className="p-12 flex flex-col items-center justify-center text-slate-400 gap-3">
            <Loader2 className="w-6 h-6 animate-spin text-emerald-500" />
            <span className="text-xs">Fetching transactions from PostgreSQL...</span>
          </div>
        ) : error ? (
          <div className="p-8 text-center text-rose-400 text-sm">
            <AlertCircle className="w-6 h-6 mx-auto mb-2" />
            {error}
          </div>
        ) : !Array.isArray(transactions) || transactions.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-sm">
            No transactions found matching your criteria.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-wider font-semibold bg-slate-950/40">
                  <th className="py-3.5 px-4">Date</th>
                  <th className="py-3.5 px-4">Type</th>
                  <th className="py-3.5 px-4">Description & Counterparty</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Account</th>
                  <th className="py-3.5 px-4 text-right">Amount</th>
                  <th className="py-3.5 px-4 text-center">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {(Array.isArray(transactions) ? transactions : []).map((tx) => {
                  const isInflow = tx.type === "INFLOW";
                  const isTransfer = tx.type === "TRANSFER";
                  return (
                    <tr key={tx.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-3.5 px-4 text-slate-400 whitespace-nowrap">
                        {new Date(tx.date).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded text-[10px] font-semibold tracking-wider uppercase ${
                            isInflow
                              ? "bg-emerald-500/10 text-emerald-400"
                              : isTransfer
                              ? "bg-purple-500/10 text-purple-400"
                              : "bg-rose-500/10 text-rose-400"
                          }`}
                        >
                          {tx.type}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-slate-200">{tx.description}</div>
                        {tx.payeeOrPayer && (
                          <div className="text-[11px] text-slate-400">{tx.payeeOrPayer}</div>
                        )}
                        {tx.reference && (
                          <div className="text-[10px] text-slate-500 font-mono">Ref: {tx.reference}</div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {tx.category ? (
                          <span
                            className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium"
                            style={{
                              backgroundColor: `${tx.category.color || "#64748b"}20`,
                              color: tx.category.color || "#94a3b8",
                            }}
                          >
                            {tx.category.name}
                          </span>
                        ) : (
                          <span className="text-slate-500 text-[11px]">
                            {isTransfer ? "Internal Transfer" : "—"}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-slate-300 whitespace-nowrap">
                        <div>{tx.account?.name || "Account"}</div>
                        {tx.destinationAccount && (
                          <div className="text-[10px] text-purple-400">
                            → {tx.destinationAccount.name}
                          </div>
                        )}
                      </td>
                      <td
                        className={`py-3.5 px-4 text-right font-semibold whitespace-nowrap ${
                          isInflow
                            ? "text-emerald-400"
                            : isTransfer
                            ? "text-purple-400"
                            : "text-rose-400"
                        }`}
                      >
                        {isInflow ? "+" : isTransfer ? "⇄ " : "-"}
                        {formatCurrency(Number(tx.amount))}
                        {Number(tx.fee) > 0 && (
                          <div className="text-[10px] text-slate-500 font-normal">
                            fee: {formatCurrency(Number(tx.fee))}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-center whitespace-nowrap">
                        <span className="inline-flex px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/10 text-emerald-400">
                          {tx.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <button
                          onClick={() => handleDelete(tx.id)}
                          title="Void / Delete"
                          className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* New Transaction Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg p-6 shadow-2xl relative">
            <button
              onClick={() => setShowCreateModal(false)}
              className="absolute top-5 right-5 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-bold text-white mb-1">Record Ledger Entry</h3>
            <p className="text-xs text-slate-400 mb-5">
              Updates account balance atomically inside PostgreSQL transaction
            </p>

            {modalError && (
              <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{modalError}</span>
              </div>
            )}

            <form onSubmit={handleCreateSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-3 gap-2">
                {(["OUTFLOW", "INFLOW", "TRANSFER"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setFormData((prev) => ({ ...prev, type: t }))}
                    className={`py-2 text-center rounded-xl font-semibold border transition-all ${
                      formData.type === t
                        ? t === "INFLOW"
                          ? "bg-emerald-500/20 border-emerald-500 text-emerald-400"
                          : t === "TRANSFER"
                          ? "bg-purple-500/20 border-purple-500 text-purple-400"
                          : "bg-rose-500/20 border-rose-500 text-rose-400"
                        : "border-slate-800 text-slate-400 hover:bg-slate-800/50"
                    }`}
                  >
                    {t === "INFLOW" ? "Inflow (+)" : t === "TRANSFER" ? "Transfer (⇄)" : "Outflow (-)"}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Source Account *</label>
                  <select
                    value={formData.accountId}
                    onChange={(e) => setFormData((prev) => ({ ...prev, accountId: e.target.value }))}
                    required
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
                  >
                    {accounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.name} ({formatPHP(Number(acc.balance))})
                      </option>
                    ))}
                  </select>
                </div>

                {formData.type === "TRANSFER" ? (
                  <div>
                    <label className="block text-purple-400 mb-1 font-medium">Destination Account *</label>
                    <select
                      value={formData.destinationAccountId}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, destinationAccountId: e.target.value }))
                      }
                      required
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-purple-500"
                    >
                      <option value="">Select Destination</option>
                      {accounts
                        .filter((a) => a.id !== formData.accountId)
                        .map((acc) => (
                          <option key={acc.id} value={acc.id}>
                            {acc.name} ({formatPHP(Number(acc.balance))})
                          </option>
                        ))}
                    </select>
                  </div>
                ) : (
                  <div>
                    <label className="block text-slate-400 mb-1 font-medium">Category</label>
                    <select
                      value={formData.categoryId}
                      onChange={(e) => setFormData((prev) => ({ ...prev, categoryId: e.target.value }))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
                    >
                      <option value="">Uncategorized</option>
                      {categories
                        .filter((c) => (formData.type === "INFLOW" ? c.type === "INCOME" : c.type === "EXPENSE"))
                        .map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {cat.name}
                          </option>
                        ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Amount (₱) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={formData.amount}
                    onChange={(e) => setFormData((prev) => ({ ...prev, amount: e.target.value }))}
                    placeholder="0.00"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Transaction Date *</label>
                  <input
                    type="date"
                    required
                    value={formData.date}
                    onChange={(e) => setFormData((prev) => ({ ...prev, date: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-medium">Description *</label>
                <input
                  type="text"
                  required
                  value={formData.description}
                  onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
                  placeholder="e.g. AWS Cloud Cluster Invoice, Client Retainer"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Payee / Client Name</label>
                  <input
                    type="text"
                    value={formData.payeeOrPayer}
                    onChange={(e) => setFormData((prev) => ({ ...prev, payeeOrPayer: e.target.value }))}
                    placeholder="e.g. Amazon Web Services, Acme Corp"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Reference Code</label>
                  <input
                    type="text"
                    value={formData.reference}
                    onChange={(e) => setFormData((prev) => ({ ...prev, reference: e.target.value }))}
                    placeholder="e.g. INV-9821, WIRE-01"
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
                  <span>Commit Transaction to Ledger</span>
                )}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Import CSV Modal */}
      {showImportModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg p-6 shadow-2xl relative">
            <button
              onClick={() => setShowImportModal(false)}
              className="absolute top-5 right-5 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-bold text-white mb-1">Import Statement CSV</h3>
            <p className="text-xs text-slate-400 mb-4">
              Server parses, validates, deduplicates, and bulk inserts into ledger
            </p>

            {modalError && (
              <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{modalError}</span>
              </div>
            )}

            {importResult && (
              <div className="mb-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{importResult.message}</span>
              </div>
            )}

            <form onSubmit={handleImportSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-400 mb-1 font-medium">Select Target Account *</label>
                <select
                  value={importAccountId}
                  onChange={(e) => setImportAccountId(e.target.value)}
                  required
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
                >
                  {accounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name} ({formatPHP(Number(acc.balance))})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-medium">
                  Paste CSV Statement Data *
                </label>
                <p className="text-[10px] text-slate-500 mb-1.5">
                  Headers required: <code>Date, Amount, Description</code> (Optional: Type, Payee, Reference)
                </p>
                <textarea
                  rows={6}
                  required
                  value={csvText}
                  onChange={(e) => setCsvText(e.target.value)}
                  placeholder={`Date,Amount,Type,Description\n2026-11-20,1200.00,INFLOW,Client Consulting Retainer\n2026-11-22,350.00,OUTFLOW,Software Tooling Cloud`}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-white font-mono text-[11px] focus:outline-none focus:border-emerald-500"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full mt-2 py-2.5 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-emerald-500/10"
              >
                {isSubmitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <span>Run Server Deduplication & Bulk Import</span>
                )}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
