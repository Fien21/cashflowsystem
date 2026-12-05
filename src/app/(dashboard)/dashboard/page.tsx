"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, RefreshCw, Sigma, ArrowRight } from "lucide-react";
import { api } from "@/lib/api-client";
import { formatPHP } from "@/lib/formatters";

interface FundSummary {
  funds: {
    slug: string;
    code: string;
    label: string;
    color: string;
    total: number;
    count: number;
  }[];
  overallTotal: number;
}

export default function OverallTotalPage() {
  const [data, setData] = useState<FundSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setIsLoading(true);
    setError(null);
    try {
      setData(await api.get<FundSummary>("/api/v1/funds"));
    } catch (err: any) {
      setError(err.message || "Failed to load totals");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-100 flex items-center gap-2">
            <Sigma className="w-6 h-6 text-emerald-400" /> Overall Total
          </h1>
          <p className="text-sm text-slate-400">
            Donation + Pickleball + Collection + Others
          </p>
        </div>
        <button
          onClick={load}
          className="flex items-center gap-2 px-3 py-2 text-xs rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800"
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} /> Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          {error}
        </div>
      )}

      {isLoading && !data ? (
        <div className="flex items-center gap-2 text-slate-400">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading…
        </div>
      ) : data ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {data.funds.map((f) => (
              <Link
                key={f.slug}
                href={`/dashboard/funds/${f.slug}`}
                className="group rounded-xl border border-slate-800 bg-slate-900/60 p-5 hover:border-emerald-500/40 transition-colors"
              >
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>
                    <span className="font-mono text-slate-500 mr-1">{f.code}</span>
                    {f.label}
                  </span>
                  <span className="w-2.5 h-2.5 rounded-full" style={{ background: f.color }} />
                </div>
                <div className="mt-2 text-2xl font-semibold text-slate-100">
                  {formatPHP(f.total)}
                </div>
                <div className="mt-1 flex items-center justify-between text-xs text-slate-500">
                  <span>{f.count} entries</span>
                  <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              </Link>
            ))}
          </div>

          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <div className="text-sm font-medium text-emerald-300">Overall Total</div>
              <div className="text-xs text-slate-400">All funds combined</div>
            </div>
            <div className="text-4xl font-bold text-emerald-400">
              {formatPHP(data.overallTotal)}
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-slate-900 text-slate-400">
                <tr>
                  <th className="text-left px-4 py-2.5 font-medium">Fund</th>
                  <th className="text-right px-4 py-2.5 font-medium">Entries</th>
                  <th className="text-right px-4 py-2.5 font-medium">Total</th>
                </tr>
              </thead>
              <tbody>
                {data.funds.map((f) => (
                  <tr key={f.slug} className="border-t border-slate-800">
                    <td className="px-4 py-2.5 text-slate-200">
                      <span className="font-mono text-slate-500 mr-2">{f.code}</span>
                      {f.label}
                    </td>
                    <td className="px-4 py-2.5 text-right text-slate-400">{f.count}</td>
                    <td className="px-4 py-2.5 text-right font-mono">{formatPHP(f.total)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-slate-700 bg-slate-900/60">
                  <td className="px-4 py-2.5 font-semibold text-slate-100">Overall Total</td>
                  <td className="px-4 py-2.5 text-right text-slate-400">
                    {data.funds.reduce((n, f) => n + f.count, 0)}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono font-semibold text-emerald-400">
                    {formatPHP(data.overallTotal)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </>
      ) : null}
    </div>
  );
}
