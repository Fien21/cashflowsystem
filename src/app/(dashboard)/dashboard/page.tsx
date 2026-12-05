"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, RefreshCw, Sigma, ArrowRight, Download } from "lucide-react";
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
    percentage: number;
  }[];
  overallTotal: number;
  overallCount: number;
  recentEntries: {
    id: string;
    fundSlug: string;
    fundCode: string;
    fundLabel: string;
    fundColor: string;
    amount: number;
    date: string;
    description: string;
    payeeOrPayer: string | null;
  }[];
}

function formatCalendarDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-PH", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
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
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-100 flex items-center gap-2">
            <Sigma className="w-6 h-6 text-emerald-400" /> Overall Total
          </h1>
          <p className="text-sm text-slate-400">
            01 Donation • 02 Pickleball • 03 Collection • 04 Others
          </p>
        </div>
        <div className="flex items-center gap-2">
          <a
            href="/api/v1/reports/export-csv"
            className="flex items-center gap-2 px-3 py-2 text-xs rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800 transition-colors"
          >
            <Download className="w-4 h-4" /> Export CSV
          </a>
          <button
            onClick={load}
            className="flex items-center gap-2 px-3 py-2 text-xs rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} /> Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          {error}
        </div>
      )}

      {isLoading && !data ? (
        <div className="flex items-center gap-2 text-slate-400 py-8">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading…
        </div>
      ) : data ? (
        <>
          {/* Grand Overall Total Hero Banner */}
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <div className="text-sm font-medium text-emerald-300">Overall Total</div>
              <div className="text-xs text-slate-400">
                All 4 categories combined ({data.overallCount}{" "}
                {data.overallCount === 1 ? "entry" : "entries"})
              </div>
            </div>
            <div className="text-3xl sm:text-4xl font-bold font-mono text-emerald-400">
              {formatPHP(data.overallTotal)}
            </div>
          </div>

          {/* 4 Category Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {data.funds.map((f) => (
              <Link
                key={f.slug}
                href={`/dashboard/funds/${f.slug}`}
                className="group rounded-xl border border-slate-800 bg-slate-900/60 p-5 hover:border-emerald-500/40 transition-colors flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>
                      <span className="font-mono text-slate-500 mr-1.5">{f.code}</span>
                      {f.label}
                    </span>
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ background: f.color }}
                    />
                  </div>
                  <div className="mt-2.5 text-2xl font-semibold font-mono text-slate-100">
                    {formatPHP(f.total)}
                  </div>
                </div>

                <div className="mt-4 space-y-2">
                  <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${Math.min(100, f.percentage)}%`,
                        background: f.color,
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>
                      {f.count} {f.count === 1 ? "entry" : "entries"} • {f.percentage}%
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-emerald-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                </div>
              </Link>
            ))}
          </div>

          {/* Summary Breakdown Table */}
          <div className="rounded-xl border border-slate-800 overflow-hidden">
            <div className="px-4 py-3 bg-slate-900/80 border-b border-slate-800 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Summary by Category
            </div>
            <table className="w-full text-sm">
              <thead className="bg-slate-900/50 text-slate-400">
                <tr>
                  <th className="text-left px-4 py-2.5 font-medium">Category</th>
                  <th className="text-right px-4 py-2.5 font-medium">Entries</th>
                  <th className="text-right px-4 py-2.5 font-medium">Share</th>
                  <th className="text-right px-4 py-2.5 font-medium">Total</th>
                </tr>
              </thead>
              <tbody>
                {data.funds.map((f) => (
                  <tr key={f.slug} className="border-t border-slate-800 hover:bg-slate-900/40">
                    <td className="px-4 py-2.5 text-slate-200">
                      <Link
                        href={`/dashboard/funds/${f.slug}`}
                        className="inline-flex items-center gap-2 hover:text-emerald-400 transition-colors"
                      >
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ background: f.color }}
                        />
                        <span className="font-mono text-xs text-slate-500">{f.code}</span>
                        <span>{f.label}</span>
                      </Link>
                    </td>
                    <td className="px-4 py-2.5 text-right text-slate-400">{f.count}</td>
                    <td className="px-4 py-2.5 text-right text-slate-400 font-mono text-xs">
                      {f.percentage}%
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-slate-100">
                      {formatPHP(f.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-slate-700 bg-slate-900/60">
                  <td className="px-4 py-3 font-semibold text-slate-100">Overall Total</td>
                  <td className="px-4 py-3 text-right text-slate-300 font-medium">
                    {data.overallCount}
                  </td>
                  <td className="px-4 py-3 text-right text-slate-400 font-mono text-xs">
                    {data.overallCount > 0 ? "100%" : "0%"}
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-bold text-emerald-400">
                    {formatPHP(data.overallTotal)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Recent Entries Across All 4 Categories */}
          <div className="rounded-xl border border-slate-800 overflow-hidden">
            <div className="px-4 py-3 bg-slate-900/80 border-b border-slate-800 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Recent Entries
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-900/50 text-slate-400">
                  <tr>
                    <th className="text-left px-4 py-2.5 font-medium">Date</th>
                    <th className="text-left px-4 py-2.5 font-medium">Category</th>
                    <th className="text-left px-4 py-2.5 font-medium">Received from</th>
                    <th className="text-left px-4 py-2.5 font-medium">Description</th>
                    <th className="text-right px-4 py-2.5 font-medium">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recentEntries.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                        No entries recorded yet. Select a category in the sidebar to add your first entry.
                      </td>
                    </tr>
                  ) : (
                    data.recentEntries.map((entry) => (
                      <tr
                        key={entry.id}
                        className="border-t border-slate-800 hover:bg-slate-900/40"
                      >
                        <td className="px-4 py-2.5 whitespace-nowrap text-slate-300">
                          {formatCalendarDate(entry.date)}
                        </td>
                        <td className="px-4 py-2.5 whitespace-nowrap">
                          <Link
                            href={`/dashboard/funds/${entry.fundSlug}`}
                            className="inline-flex items-center gap-1.5 rounded-md border border-slate-800 bg-slate-900 px-2 py-0.5 text-xs text-slate-200 hover:border-emerald-500/40"
                          >
                            <span
                              className="w-2 h-2 rounded-full"
                              style={{ background: entry.fundColor }}
                            />
                            <span className="font-mono text-slate-500">
                              {entry.fundCode}
                            </span>
                            <span>{entry.fundLabel}</span>
                          </Link>
                        </td>
                        <td className="px-4 py-2.5 text-slate-300">
                          {entry.payeeOrPayer || "—"}
                        </td>
                        <td className="px-4 py-2.5 text-slate-300">
                          {entry.description}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono text-emerald-400">
                          {formatPHP(entry.amount)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
