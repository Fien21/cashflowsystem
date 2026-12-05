"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Loader2, PlusCircle, Trash2 } from "lucide-react";
import { api } from "@/lib/api-client";
import { formatPHP } from "@/lib/formatters";
import { getFund } from "@/lib/funds";

interface FundEntries {
  fund: { slug: string; code: string; label: string; color: string };
  total: number;
  count: number;
  entries: {
    id: string;
    amount: number;
    date: string;
    description: string;
    payeeOrPayer: string | null;
  }[];
}

const today = () => new Date().toISOString().slice(0, 10);
const inputCls =
  "rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500/60";

export default function FundPage() {
  const { slug } = useParams<{ slug: string }>();
  const fund = getFund(slug);

  const [data, setData] = useState<FundEntries | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [date, setDate] = useState(today());
  const [payeeOrPayer, setPayeeOrPayer] = useState("");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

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
    load();
  }, [load]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      await api.post(`/api/v1/funds/${slug}`, { date, payeeOrPayer, description, amount });
      setAmount("");
      setDescription("");
      setPayeeOrPayer("");
      await load();
    } catch (err: any) {
      setFormError(err.message || "Failed to save entry");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this entry?")) return;
    try {
      await api.delete(`/api/v1/transactions/${id}`);
      await load();
    } catch (err: any) {
      setError(err.message || "Failed to delete entry");
    }
  };

  if (!fund) {
    return <p className="text-slate-400">Fund not found.</p>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <div className="font-mono text-xs text-slate-500">{fund.code}</div>
          <h1 className="text-2xl font-semibold text-slate-100 flex items-center gap-2">
            <span className="w-3 h-3 rounded-full" style={{ background: fund.color }} />
            {fund.label}
          </h1>
        </div>
        <div className="text-right">
          <div className="text-xs text-slate-400">Total {fund.label}</div>
          <div className="text-3xl font-bold text-emerald-400">
            {formatPHP(data?.total ?? 0)}
          </div>
        </div>
      </div>

      <form
        onSubmit={submit}
        className="grid gap-3 rounded-xl border border-slate-800 bg-slate-900/60 p-4 md:grid-cols-[150px_1fr_1fr_150px_auto]"
      >
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputCls} required />
        <input
          placeholder="Received from (optional)"
          value={payeeOrPayer}
          onChange={(e) => setPayeeOrPayer(e.target.value)}
          className={inputCls}
        />
        <input
          placeholder="Description (optional)"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className={inputCls}
        />
        <input
          type="number"
          step="0.01"
          min="0.01"
          placeholder="Amount"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className={inputCls}
          required
        />
        <button
          disabled={saving}
          className="flex items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <PlusCircle className="w-4 h-4" />}
          Add
        </button>
        {formError && <p className="md:col-span-5 text-sm text-rose-400">{formError}</p>}
      </form>

      {error && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          {error}
        </div>
      )}

      <div className="rounded-xl border border-slate-800 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-900 text-slate-400">
            <tr>
              <th className="text-left px-4 py-2.5 font-medium">Date</th>
              <th className="text-left px-4 py-2.5 font-medium">Received from</th>
              <th className="text-left px-4 py-2.5 font-medium">Description</th>
              <th className="text-right px-4 py-2.5 font-medium">Amount</th>
              <th className="w-12" />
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
                  No entries yet.
                </td>
              </tr>
            ) : (
              data.entries.map((e) => (
                <tr key={e.id} className="border-t border-slate-800 hover:bg-slate-900/40">
                  <td className="px-4 py-2.5 whitespace-nowrap text-slate-300">
                    {new Date(e.date).toLocaleDateString("en-PH")}
                  </td>
                  <td className="px-4 py-2.5 text-slate-300">{e.payeeOrPayer || "—"}</td>
                  <td className="px-4 py-2.5 text-slate-300">{e.description}</td>
                  <td className="px-4 py-2.5 text-right font-mono text-slate-100">
                    {formatPHP(e.amount)}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <button
                      onClick={() => remove(e.id)}
                      className="text-slate-500 hover:text-rose-400"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
          {data && data.entries.length > 0 && (
            <tfoot>
              <tr className="border-t border-slate-700 bg-slate-900/60">
                <td colSpan={3} className="px-4 py-2.5 font-semibold text-slate-100">
                  Total ({data.count} entries)
                </td>
                <td className="px-4 py-2.5 text-right font-mono font-semibold text-emerald-400">
                  {formatPHP(data.total)}
                </td>
                <td />
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}
