"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

type Category = "DONATION" | "PICKLEBALL" | "COLLECTION" | "OTHERS";
type View = Category | "TOTAL";

type Entry = {
  id: string;
  category: Category;
  amount: string | number;
  description: string | null;
  date: string;
};

const CATEGORIES: { key: Category; code: string; label: string; icon: string }[] = [
  { key: "DONATION", code: "01", label: "Donation", icon: "🤝" },
  { key: "PICKLEBALL", code: "02", label: "Pickleball", icon: "🏓" },
  { key: "COLLECTION", code: "03", label: "Collection", icon: "🧾" },
  { key: "OTHERS", code: "04", label: "Others", icon: "📦" },
];

const peso = new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" });
const fmt = (n: number) => peso.format(n);
const today = () => new Date().toISOString().slice(0, 10);

export default function CashflowApp() {
  const [view, setView] = useState<View>("DONATION");
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/entries", { cache: "no-store" });
      if (!res.ok) throw new Error((await res.json()).error ?? "Failed to load");
      setEntries(await res.json());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const totals = useMemo(() => {
    const t: Record<Category, number> = { DONATION: 0, PICKLEBALL: 0, COLLECTION: 0, OTHERS: 0 };
    for (const e of entries) t[e.category] += Number(e.amount);
    return t;
  }, [entries]);
  const overall = Object.values(totals).reduce((a, b) => a + b, 0);

  return (
    <div className="flex min-h-screen bg-[#060b14] text-slate-200">
      {/* Sidebar */}
      <aside className="w-64 shrink-0 border-r border-slate-800 bg-[#0a1120] p-4 flex flex-col">
        <div className="flex items-center gap-3 mb-8 px-1">
          <div className="h-10 w-10 rounded-lg bg-emerald-500 text-[#06281c] font-bold grid place-items-center">
            CF
          </div>
          <div>
            <div className="font-semibold text-sm">Cashflow System</div>
            <div className="text-xs text-emerald-400 font-mono">⊙ Core Ledger v1.0</div>
          </div>
        </div>

        <nav className="flex flex-col gap-1">
          {CATEGORIES.map((c) => (
            <NavItem
              key={c.key}
              active={view === c.key}
              onClick={() => setView(c.key)}
              label={
                <>
                  <span className="font-mono text-xs text-slate-500 mr-2">{c.code}</span>
                  {c.label}
                </>
              }
              icon={c.icon}
            />
          ))}
        </nav>

        <div className="mt-4 pt-4 border-t border-slate-800">
          <NavItem
            active={view === "TOTAL"}
            onClick={() => setView("TOTAL")}
            label="Overall Total"
            icon="Σ"
          />
        </div>

        <div className="mt-auto rounded-lg border border-slate-800 bg-slate-900/50 p-3">
          <div className="text-xs text-slate-500">Overall Total</div>
          <div className="text-lg font-semibold text-emerald-400">{fmt(overall)}</div>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 p-8 overflow-auto">
        {error && (
          <div className="mb-4 rounded-lg border border-red-800 bg-red-950/50 px-4 py-3 text-sm text-red-300">
            {error}
          </div>
        )}
        {loading ? (
          <p className="text-slate-500">Loading…</p>
        ) : view === "TOTAL" ? (
          <OverallView totals={totals} overall={overall} entries={entries} onSelect={setView} />
        ) : (
          <CategoryView
            category={CATEGORIES.find((c) => c.key === view)!}
            entries={entries.filter((e) => e.category === view)}
            total={totals[view]}
            onChange={load}
          />
        )}
      </main>
    </div>
  );
}

function NavItem({
  active,
  onClick,
  label,
  icon,
}: {
  active: boolean;
  onClick: () => void;
  label: React.ReactNode;
  icon: string;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-left transition-colors border ${
        active
          ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-300"
          : "border-transparent text-slate-400 hover:bg-slate-800/60 hover:text-slate-200"
      }`}
    >
      <span className="w-5 text-center">{icon}</span>
      <span>{label}</span>
    </button>
  );
}

function CategoryView({
  category,
  entries,
  total,
  onChange,
}: {
  category: (typeof CATEGORIES)[number];
  entries: Entry[];
  total: number;
  onChange: () => Promise<void>;
}) {
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(today());
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      const res = await fetch("/api/entries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category: category.key, amount, description, date }),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? "Failed to save");
      setAmount("");
      setDescription("");
      await onChange();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  async function remove(id: string) {
    if (!confirm("Delete this entry?")) return;
    await fetch(`/api/entries/${id}`, { method: "DELETE" });
    await onChange();
  }

  return (
    <div className="max-w-4xl">
      <div className="flex items-end justify-between mb-6">
        <div>
          <div className="font-mono text-xs text-slate-500">{category.code}</div>
          <h1 className="text-2xl font-semibold">
            {category.icon} {category.label}
          </h1>
        </div>
        <div className="text-right">
          <div className="text-xs text-slate-500">Total {category.label}</div>
          <div className="text-2xl font-semibold text-emerald-400">{fmt(total)}</div>
        </div>
      </div>

      <form
        onSubmit={submit}
        className="mb-6 grid gap-3 rounded-xl border border-slate-800 bg-[#0a1120] p-4 sm:grid-cols-[140px_1fr_160px_auto]"
      >
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-sm"
          required
        />
        <input
          placeholder="Description (optional)"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-sm"
        />
        <input
          type="number"
          step="0.01"
          min="0.01"
          placeholder="Amount"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className="rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-sm"
          required
        />
        <button
          disabled={saving}
          className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-medium text-[#06281c] hover:bg-emerald-400 disabled:opacity-50"
        >
          {saving ? "Saving…" : "Add"}
        </button>
        {formError && <p className="sm:col-span-4 text-sm text-red-400">{formError}</p>}
      </form>

      <div className="rounded-xl border border-slate-800 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-900 text-slate-400">
            <tr>
              <th className="text-left px-4 py-2 font-medium">Date</th>
              <th className="text-left px-4 py-2 font-medium">Description</th>
              <th className="text-right px-4 py-2 font-medium">Amount</th>
              <th className="w-16" />
            </tr>
          </thead>
          <tbody>
            {entries.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-slate-500">
                  No entries yet.
                </td>
              </tr>
            ) : (
              entries.map((e) => (
                <tr key={e.id} className="border-t border-slate-800">
                  <td className="px-4 py-2 whitespace-nowrap">
                    {new Date(e.date).toLocaleDateString("en-PH")}
                  </td>
                  <td className="px-4 py-2 text-slate-300">{e.description || "—"}</td>
                  <td className="px-4 py-2 text-right font-mono">{fmt(Number(e.amount))}</td>
                  <td className="px-4 py-2 text-right">
                    <button
                      onClick={() => remove(e.id)}
                      className="text-xs text-slate-500 hover:text-red-400"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
          {entries.length > 0 && (
            <tfoot>
              <tr className="border-t border-slate-700 bg-slate-900/60">
                <td colSpan={2} className="px-4 py-2 font-medium">
                  Total
                </td>
                <td className="px-4 py-2 text-right font-mono font-semibold text-emerald-400">
                  {fmt(total)}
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

function OverallView({
  totals,
  overall,
  entries,
  onSelect,
}: {
  totals: Record<Category, number>;
  overall: number;
  entries: Entry[];
  onSelect: (v: View) => void;
}) {
  return (
    <div className="max-w-4xl">
      <h1 className="text-2xl font-semibold mb-6">Σ Overall Total</h1>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
        {CATEGORIES.map((c) => (
          <button
            key={c.key}
            onClick={() => onSelect(c.key)}
            className="rounded-xl border border-slate-800 bg-[#0a1120] p-4 text-left hover:border-emerald-500/40"
          >
            <div className="text-xs text-slate-500">
              <span className="font-mono">{c.code}</span> {c.label}
            </div>
            <div className="mt-1 text-xl font-semibold">{fmt(totals[c.key])}</div>
            <div className="text-xs text-slate-500">
              {entries.filter((e) => e.category === c.key).length} entries
            </div>
          </button>
        ))}
      </div>

      <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-6 flex items-center justify-between">
        <div>
          <div className="text-sm text-emerald-300">Overall Total</div>
          <div className="text-xs text-slate-400">Donation + Pickleball + Collection + Others</div>
        </div>
        <div className="text-3xl font-bold text-emerald-400">{fmt(overall)}</div>
      </div>
    </div>
  );
}
