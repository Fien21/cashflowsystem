"use client";

import { useEffect, useState } from "react";
import { formatPHP } from "@/lib/formatters";
import {
  FileText,
  Plus,
  CheckCircle2,
  Clock,
  AlertTriangle,
  AlertCircle,
  Loader2,
  DollarSign,
  ArrowRight,
  X,
  CreditCard,
  Building,
} from "lucide-react";
import { api } from "@/lib/api-client";

interface InvoiceBill {
  id: string;
  type: "INVOICE" | "BILL";
  counterparty: string;
  invoiceNumber: string;
  amount: number;
  issueDate: string;
  dueDate: string;
  status: "DRAFT" | "PENDING" | "PAID" | "OVERDUE" | "CANCELLED";
  paidDate?: string | null;
  notes?: string | null;
  account?: { id: string; name: string } | null;
  category?: { id: string; name: string; color?: string | null } | null;
}

interface InvoicesBillsResponse {
  items: InvoiceBill[];
  summary: {
    totalReceivables: number;
    totalPayables: number;
    netPending: number;
    overdueCount: number;
  };
}

export default function InvoicesBillsPage() {
  const [data, setData] = useState<InvoicesBillsResponse | null>(null);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Tabs & Filters
  const [activeTab, setActiveTab] = useState<string>("ALL");
  const [search, setSearch] = useState("");

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showSettleModal, setShowSettleModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState<InvoiceBill | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Create Form State
  const [formData, setFormData] = useState({
    type: "INVOICE" as "INVOICE" | "BILL",
    counterparty: "",
    invoiceNumber: "",
    amount: "",
    issueDate: new Date().toISOString().split("T")[0],
    dueDate: new Date(Date.now() + 14 * 86400000).toISOString().split("T")[0],
    categoryId: "",
    notes: "",
  });

  // Settle Form State
  const [settleData, setSettleData] = useState({
    accountId: "",
    paidDate: new Date().toISOString().split("T")[0],
    fee: "0",
  });

  const fetchData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const query = new URLSearchParams();
      if (activeTab === "INVOICE" || activeTab === "BILL") {
        query.set("type", activeTab);
      } else if (activeTab === "OVERDUE") {
        query.set("status", "OVERDUE");
      }
      if (search) query.set("search", search);

      const [res, accRes, catRes] = await Promise.all([
        api.get<InvoicesBillsResponse>(`/api/v1/invoices-bills?${query.toString()}`),
        api.get<any>("/api/v1/accounts"),
        api.get<any[]>("/api/v1/categories"),
      ]);

      setData(res);
      setAccounts(accRes?.accounts || accRes || []);
      setCategories(catRes || []);

      if (accRes?.accounts?.[0] && !settleData.accountId) {
        setSettleData((prev) => ({ ...prev, accountId: accRes.accounts[0].id }));
      }
    } catch (err: any) {
      setError(err.message || "Failed to load invoices and bills");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    setIsSubmitting(true);

    try {
      await api.post("/api/v1/invoices-bills", {
        type: formData.type,
        counterparty: formData.counterparty.trim(),
        invoiceNumber: formData.invoiceNumber.trim(),
        amount: parseFloat(formData.amount),
        issueDate: new Date(formData.issueDate),
        dueDate: new Date(formData.dueDate),
        categoryId: formData.categoryId || undefined,
        notes: formData.notes.trim() || undefined,
      });

      setShowCreateModal(false);
      setFormData({
        type: "INVOICE",
        counterparty: "",
        invoiceNumber: "",
        amount: "",
        issueDate: new Date().toISOString().split("T")[0],
        dueDate: new Date(Date.now() + 14 * 86400000).toISOString().split("T")[0],
        categoryId: "",
        notes: "",
      });
      fetchData();
    } catch (err: any) {
      setModalError(err.message || "Failed to create invoice or bill");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSettleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) return;
    setModalError(null);
    setIsSubmitting(true);

    try {
      await api.post(`/api/v1/invoices-bills/${selectedItem.id}/pay`, {
        accountId: settleData.accountId,
        paidDate: new Date(settleData.paidDate),
        fee: parseFloat(settleData.fee) || 0,
      });

      setShowSettleModal(false);
      setSelectedItem(null);
      fetchData();
    } catch (err: any) {
      setModalError(err.message || "Failed to settle payment");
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
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Accounts Receivable & Payable (AR / AP)
          </h1>
          <p className="text-sm text-slate-400">
            Track customer invoicing, vendor bills, and trigger atomic ledger settlement
          </p>
        </div>
        <button
          onClick={() => {
            setModalError(null);
            setShowCreateModal(true);
          }}
          className="flex items-center gap-2 px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold rounded-xl text-xs shadow-lg shadow-emerald-500/10 transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Invoice / Bill</span>
        </button>
      </div>

      {/* Summary KPI Grid */}
      {data?.summary && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Pending Invoices (AR)
            </span>
            <div className="text-2xl font-bold text-emerald-400 mt-1">
              +{formatCurrency(data.summary.totalReceivables)}
            </div>
            <p className="text-xs text-slate-500 mt-1">Expected money in</p>
          </div>

          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Pending Bills (AP)
            </span>
            <div className="text-2xl font-bold text-rose-400 mt-1">
              -{formatCurrency(data.summary.totalPayables)}
            </div>
            <p className="text-xs text-slate-500 mt-1">Committed obligations</p>
          </div>

          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Net Pending Liquidity
            </span>
            <div
              className={`text-2xl font-bold mt-1 ${
                data.summary.netPending >= 0 ? "text-emerald-400" : "text-rose-400"
              }`}
            >
              {data.summary.netPending >= 0 ? "+" : ""}
              {formatCurrency(data.summary.netPending)}
            </div>
            <p className="text-xs text-slate-500 mt-1">Receivables minus Payables</p>
          </div>

          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Overdue Items
            </span>
            <div className="text-2xl font-bold text-amber-400 mt-1">
              {data.summary.overdueCount}
            </div>
            <p className="text-xs text-slate-500 mt-1">Requires immediate attention</p>
          </div>
        </div>
      )}

      {/* Tabs Bar */}
      <div className="flex items-center space-x-2 border-b border-slate-800 pb-2">
        {[
          { key: "ALL", label: "All Items" },
          { key: "INVOICE", label: "Receivables (Invoices)" },
          { key: "BILL", label: "Payables (Bills)" },
          { key: "OVERDUE", label: "Overdue Only" },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-medium transition-colors ${
              activeTab === tab.key
                ? "bg-slate-800 text-white font-semibold"
                : "text-slate-400 hover:text-white"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        {isLoading ? (
          <div className="p-16 flex flex-col items-center justify-center text-slate-400 gap-3">
            <Loader2 className="w-6 h-6 animate-spin text-emerald-500" />
            <span className="text-xs">Loading obligations...</span>
          </div>
        ) : error ? (
          <div className="p-8 text-center text-rose-400 text-sm">{error}</div>
        ) : data?.items?.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-sm">
            No invoices or bills found in this view.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-wider font-semibold bg-slate-950/40">
                  <th className="py-3.5 px-4">Item #</th>
                  <th className="py-3.5 px-4">Type</th>
                  <th className="py-3.5 px-4">Counterparty (Client / Vendor)</th>
                  <th className="py-3.5 px-4">Due Date</th>
                  <th className="py-3.5 px-4 text-right">Amount</th>
                  <th className="py-3.5 px-4 text-center">Status</th>
                  <th className="py-3.5 px-4 text-right">Settlement</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {(Array.isArray(data?.items) ? data.items : []).map((item) => {
                  const isInvoice = item.type === "INVOICE";
                  const isPaid = item.status === "PAID";
                  const isOverdue = item.status === "OVERDUE";
                  return (
                    <tr key={item.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-medium text-slate-300">
                        {item.invoiceNumber}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded text-[10px] font-semibold tracking-wider uppercase ${
                            isInvoice
                              ? "bg-emerald-500/10 text-emerald-400"
                              : "bg-rose-500/10 text-rose-400"
                          }`}
                        >
                          {item.type}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-white">{item.counterparty}</div>
                        {item.notes && (
                          <div className="text-[11px] text-slate-400 truncate max-w-xs">
                            {item.notes}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-slate-400">
                        {new Date(item.dueDate).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </td>
                      <td
                        className={`py-3.5 px-4 text-right font-bold ${
                          isInvoice ? "text-emerald-400" : "text-rose-400"
                        }`}
                      >
                        {isInvoice ? "+" : "-"}
                        {formatCurrency(Number(item.amount))}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded text-[10px] font-semibold uppercase ${
                            isPaid
                              ? "bg-emerald-500/10 text-emerald-400"
                              : isOverdue
                              ? "bg-rose-500/20 text-rose-400 animate-pulse"
                              : "bg-amber-500/10 text-amber-400"
                          }`}
                        >
                          {item.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        {isPaid ? (
                          <span className="text-[11px] text-slate-500 flex items-center justify-end gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                            <span>Settled</span>
                          </span>
                        ) : (
                          <button
                            onClick={() => {
                              setSelectedItem(item);
                              setModalError(null);
                              setShowSettleModal(true);
                            }}
                            className="px-3 py-1 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                          >
                            {isInvoice ? "Mark Collected" : "Pay Bill"}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* CREATE INVOICE / BILL MODAL */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg p-6 shadow-2xl relative">
            <button
              onClick={() => setShowCreateModal(false)}
              className="absolute top-5 right-5 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-bold text-white mb-1">Create Invoice or Bill</h3>
            <p className="text-xs text-slate-400 mb-5">
              Record pending Accounts Receivable (Money In) or Accounts Payable (Money Out)
            </p>

            {modalError && (
              <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{modalError}</span>
              </div>
            )}

            <form onSubmit={handleCreateSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setFormData((prev) => ({ ...prev, type: "INVOICE" }))}
                  className={`py-2 text-center rounded-xl font-semibold border transition-all ${
                    formData.type === "INVOICE"
                      ? "bg-emerald-500/20 border-emerald-500 text-emerald-400"
                      : "border-slate-800 text-slate-400"
                  }`}
                >
                  Receivable Invoice (Inflow)
                </button>
                <button
                  type="button"
                  onClick={() => setFormData((prev) => ({ ...prev, type: "BILL" }))}
                  className={`py-2 text-center rounded-xl font-semibold border transition-all ${
                    formData.type === "BILL"
                      ? "bg-rose-500/20 border-rose-500 text-rose-400"
                      : "border-slate-800 text-slate-400"
                  }`}
                >
                  Payable Bill (Outflow)
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">
                    {formData.type === "INVOICE" ? "Client Name *" : "Vendor Name *"}
                  </label>
                  <input
                    type="text"
                    required
                    placeholder={formData.type === "INVOICE" ? "e.g. Acme Corp" : "e.g. AWS"}
                    value={formData.counterparty}
                    onChange={(e) => setFormData({ ...formData, counterparty: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Invoice / Reference # *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. INV-2026-001"
                    value={formData.invoiceNumber}
                    onChange={(e) => setFormData({ ...formData, invoiceNumber: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Amount (₱) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    placeholder="0.00"
                    value={formData.amount}
                    onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Issue Date *</label>
                  <input
                    type="date"
                    required
                    value={formData.issueDate}
                    onChange={(e) => setFormData({ ...formData, issueDate: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Due Date *</label>
                  <input
                    type="date"
                    required
                    value={formData.dueDate}
                    onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-medium">Category</label>
                <select
                  value={formData.categoryId}
                  onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
                >
                  <option value="">Select Category</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-medium">Notes / Terms</label>
                <textarea
                  rows={2}
                  placeholder="e.g. Net 30 payment terms, Wire details enclosed"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white focus:outline-none focus:border-emerald-500"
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
                  <span>Record Obligation</span>
                )}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ATOMIC SETTLEMENT MODAL */}
      {showSettleModal && selectedItem && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-6 shadow-2xl relative">
            <button
              onClick={() => setShowSettleModal(false)}
              className="absolute top-5 right-5 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-bold text-white mb-1">
              Atomic Settlement Execution
            </h3>
            <p className="text-xs text-slate-400 mb-4">
              Single-transaction settlement: records ledger entry, syncs bank balance, and marks status as PAID.
            </p>

            <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl mb-4 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-400">Target Item:</span>
                <span className="font-semibold text-white">
                  {selectedItem.counterparty} ({selectedItem.invoiceNumber})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Settlement Amount:</span>
                <span className="font-bold text-emerald-400">
                  {formatCurrency(Number(selectedItem.amount))}
                </span>
              </div>
            </div>

            {modalError && (
              <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{modalError}</span>
              </div>
            )}

            <form onSubmit={handleSettleSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-400 mb-1 font-medium">
                  {selectedItem.type === "INVOICE"
                    ? "Deposit Funds Into Account *"
                    : "Pay Out Of Account *"}
                </label>
                <select
                  value={settleData.accountId}
                  onChange={(e) => setSettleData({ ...settleData, accountId: e.target.value })}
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

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Settlement Date *</label>
                  <input
                    type="date"
                    required
                    value={settleData.paidDate}
                    onChange={(e) => setSettleData({ ...settleData, paidDate: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Processing Fee (₱)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    value={settleData.fee}
                    onChange={(e) => setSettleData({ ...settleData, fee: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500 font-mono"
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
                  <span>Execute Settlement in Database</span>
                )}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
