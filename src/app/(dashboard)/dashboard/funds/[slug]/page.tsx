"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Check, Loader2, Pencil, PlusCircle, Trash2, X } from "lucide-react";
import { api } from "@/lib/api-client";
import { formatPHP } from "@/lib/formatters";
import { getFund } from "@/lib/funds";

interface FundEntry {
  id: string;
  amount: number;
  date: string;
  description: string;
  payeeOrPayer: string | null;
}

interface FundEntries {
  fund: { slug: string; code: string; label: string; color: string };
  total: number;
  count: number;
  entries: FundEntry[];
}

/** Local YYYY-MM-DD so early-morning Philippine time (UTC+8) never defaults to yesterday. */
function localToday(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function isoToInputDate(iso: string): string {
  return new Date(iso).toISOString().slice(0, 10);
}

function formatCalendarDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-PH", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

const inputCls =
  "w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500/60";

export default function FundPage() {
  const { slug } = useParams<{ slug: string }>();
  const fund = getFund(slug);

  const [data, setData] = useState<FundEntries | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [date, setDate] = useState(localToday);
  const [payeeOrPayer, setPayeeOrPayer] = useState("");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Inline edit / delete confirmation state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDate, setEditDate] = useState("");
  const [editPayer, setEditPayer] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editAmount, setEditAmount] = useState("");
  const [rowBusyId, setRowBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const notifySidebar = () => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("funds-updated"));
    }
  };

  const load = useCallback(async () => {
    setError(null);
    try {
      setData(await api.get<FundEntries>(`/api/v1/funds/${slug}`));
    } catch (err: any) {
      setError(err.message || "Failed to load entries");
    } finally {
      setIsLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    setIsLoading(true);
    setData(null);
    setEditingId(null);
    setConfirmDeleteId(null);
    load();
  }, [load]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      await api.post(`/api/v1/funds/${slug}`, {
        date,
        payeeOrPayer,
        description,
        amount,
      });
      setAmount("");
      setDescription("");
      setPayeeOrPayer("");
      await load();
      notifySidebar();
    } catch (err: any) {
      setFormError(err.message || "Failed to save entry");
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (entry: FundEntry) => {
    setConfirmDeleteId(null);
    setEditingId(entry.id);
    setEditDate(isoToInputDate(entry.date));
    setEditPayer(entry.payeeOrPayer || "");
    setEditDescription(entry.description);
    setEditAmount(String(entry.amount));
  };

  const saveEdit = async (id: string) => {
    setRowBusyId(id);
    setError(null);
    try {
      await api.patch(`/api/v1/transactions/${id}`, {
        date: editDate,
        payeeOrPayer: editPayer.trim() || null,
        description: editDescription.trim() || fund?.label || "Entry",
        amount: Number(editAmount),
      });
      setEditingId(null);
      await load();
      notifySidebar();
    } catch (err: any) {
      setError(err.message || "Failed to update entry");
    } finally {
      setRowBusyId(null);
    }
  };

  const remove = async (id: string) => {
    setRowBusyId(id);
    setError(null);
    try {
      await api.delete(`/api/v1/transactions/${id}`);
      setConfirmDeleteId(null);
      await load();
      notifySidebar();
    } catch (err: any) {
      setError(err.message || "Failed to delete entry");
    } finally {
      setRowBusyId(null);
    }
  };

  if (!fund) {
    return <p className="text-slate-400">Category not found.</p>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <div className="font-mono text-xs text-slate-500">{fund.code}</div>
          <h1 className="text-2xl font-semibold text-slate-100 flex items-center gap-2">
            <span
              className="w-3 h-3 rounded-full"
              style={{ background: fund.color }}
            />
            {fund.label}
          </h1>
        </div>
        <div className="sm:text-right">
          <div className="text-xs text-slate-400">Total {fund.label}</div>
          <div className="text-3xl font-bold font-mono text-emerald-400">
            {formatPHP(data?.total ?? 0)}
          </div>
        </div>
      </div>

      {/* Quick Entry Form */}
      <form
        onSubmit={submit}
        className="grid gap-3 rounded-xl border border-slate-800 bg-slate-900/60 p-4 md:grid-cols-[155px_1fr_1fr_160px_auto]"
      >
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className={inputCls}
          required
        />
        <input
          placeholder="Name / Received from (optional)"
          value={payeeOrPayer}
          onChange={(e) => setPayeeOrPayer(e.target.value)}
          className={inputCls}
        />
        <input
          placeholder="Notes / Description (optional)"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className={inputCls}
        />
        <input
          type="number"
          step="0.01"
          min="0.01"
          placeholder="Amount (₱)"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className={inputCls}
          required
        />
        <button
          type="submit"
          disabled={saving}
          className="flex items-center justify-center gap-2 rounded-lg bg-emerald-500 px-5 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50 cursor-pointer"
        >
          {saving ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <PlusCircle className="w-4 h-4" />
          )}
          Add
        </button>
        {formError && (
          <p className="md:col-span-5 text-sm text-rose-400">{formError}</p>
        )}
      </form>

      {error && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          {error}
        </div>
      )}

      {/* Entries Table */}
      <div className="rounded-xl border border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-900 text-slate-400">
              <tr>
                <th className="text-left px-4 py-2.5 font-medium">Date</th>
                <th className="text-left px-4 py-2.5 font-medium">Received from</th>
                <th className="text-left px-4 py-2.5 font-medium">Description</th>
                <th className="text-right px-4 py-2.5 font-medium">Amount</th>
                <th className="text-right px-4 py-2.5 font-medium w-28">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                    <Loader2 className="w-4 h-4 animate-spin inline mr-2" /> Loading…
                  </td>
                </tr>
              ) : !data || data.entries.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                    No entries yet for {fund.code} {fund.label}.
                  </td>
                </tr>
              ) : (
                data.entries.map((entry) => {
                  const isEditing = editingId === entry.id;
                  const isBusy = rowBusyId === entry.id;
                  const isConfirmingDelete = confirmDeleteId === entry.id;

                  if (isEditing) {
                    return (
                      <tr key={entry.id} className="border-t border-slate-800 bg-slate-900/70">
                        <td className="px-3 py-2">
                          <input
                            type="date"
                            value={editDate}
                            onChange={(e) => setEditDate(e.target.value)}
                            className={inputCls}
                          />
                        </td>
                        <td className="px-3 py-2">
                          <input
                            value={editPayer}
                            onChange={(e) => setEditPayer(e.target.value)}
                            placeholder="Received from"
                            className={inputCls}
                          />
                        </td>
                        <td className="px-3 py-2">
                          <input
                            value={editDescription}
                            onChange={(e) => setEditDescription(e.target.value)}
                            placeholder="Description"
                            className={inputCls}
                          />
                        </td>
                        <td className="px-3 py-2">
                          <input
                            type="number"
                            step="0.01"
                            min="0.01"
                            value={editAmount}
                            onChange={(e) => setEditAmount(e.target.value)}
                            className={`${inputCls} text-right font-mono`}
                          />
                        </td>
                        <td className="px-3 py-2 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => saveEdit(entry.id)}
                              title="Save"
                              className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 disabled:opacity-50"
                            >
                              {isBusy ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                <Check className="w-4 h-4" />
                              )}
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setEditingId(null)}
                              title="Cancel"
                              className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-slate-200"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  }

                  return (
                    <tr
                      key={entry.id}
                      className="border-t border-slate-800 hover:bg-slate-900/40"
                    >
                      <td className="px-4 py-2.5 whitespace-nowrap text-slate-300">
                        {formatCalendarDate(entry.date)}
                      </td>
                      <td className="px-4 py-2.5 text-slate-300">
                        {entry.payeeOrPayer || "—"}
                      </td>
                      <td className="px-4 py-2.5 text-slate-300">
                        {entry.description}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-slate-100">
                        {formatPHP(entry.amount)}
                      </td>
                      <td className="px-4 py-2.5 text-right whitespace-nowrap">
                        {isConfirmingDelete ? (
                          <div className="inline-flex items-center gap-1.5 text-xs">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => remove(entry.id)}
                              className="px-2 py-1 rounded bg-rose-500/20 text-rose-300 hover:bg-rose-500/30 font-medium"
                            >
                              {isBusy ? "…" : "Delete"}
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1 rounded bg-slate-800 text-slate-400 hover:text-slate-200"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => startEdit(entry)}
                              className="text-slate-500 hover:text-emerald-400 transition-colors"
                              title="Edit"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(entry.id)}
                              className="text-slate-500 hover:text-rose-400 transition-colors"
                              title="Delete"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
            {data && data.entries.length > 0 && (
              <tfoot>
                <tr className="border-t border-slate-700 bg-slate-900/60">
                  <td colSpan={3} className="px-4 py-2.5 font-semibold text-slate-100">
                    Total ({data.count} {data.count === 1 ? "entry" : "entries"})
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono font-bold text-emerald-400">
                    {formatPHP(data.total)}
                  </td>
                  <td />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    </div>
  );
}
