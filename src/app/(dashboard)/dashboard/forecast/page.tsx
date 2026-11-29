"use client";

import { useEffect, useState } from "react";
import { formatPHP, formatCompactPHP } from "@/lib/formatters";
import {
  TrendingUp,
  AlertTriangle,
  Calendar,
  DollarSign,
  Loader2,
  ShieldAlert,
  ArrowUpRight,
  ArrowDownLeft,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { api } from "@/lib/api-client";

interface ForecastTimelineItem {
  date: string;
  projectedBalance: number;
  scheduledInflow: number;
  scheduledOutflow: number;
  netChange: number;
  events: string[];
}

interface ForecastResult {
  days: number;
  startingBalance: number;
  projectedEndingBalance: number;
  minimumProjectedBalance: number;
  minimumBalanceDate: string;
  hasDeficitRisk: boolean;
  timeline: ForecastTimelineItem[];
}

export default function ForecastPage() {
  const [data, setData] = useState<ForecastResult | null>(null);
  const [days, setDays] = useState<number>(30);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchForecast = async (projectionDays: number) => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await api.get<ForecastResult>(
        `/api/v1/analytics/forecast?days=${projectionDays}`
      );
      setData(res);
    } catch (err: any) {
      setError(err.message || "Failed to load projection timeline");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchForecast(days);
  }, [days]);

  const formatCurrency = (val: number) => formatPHP(val);

  return (
    <div className="space-y-6">
      {/* Header & Days Toggle */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Cashflow Projections & Runway
          </h1>
          <p className="text-sm text-slate-400">
            Deterministic forward modeling combining recurring rules, pending AR/AP, and bank liquidity
          </p>
        </div>

        {/* 30 / 60 / 90 Days Toggle */}
        <div className="flex items-center bg-slate-900 border border-slate-800 p-1 rounded-xl">
          {[30, 60, 90].map((d) => (
            <button
              key={d}
              onClick={() => setDays(d)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                days === d
                  ? "bg-emerald-500 text-slate-950 shadow-md"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              {d} Days
            </button>
          ))}
        </div>
      </div>

      {/* Deficit Warning Banner if Balance Ever Drops Negative */}
      {data?.hasDeficitRisk && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center gap-3 text-rose-300">
          <ShieldAlert className="w-5 h-5 shrink-0 text-rose-400" />
          <div className="text-xs">
            <span className="font-bold">Liquidity Deficit Warning: </span>
            <span>
              Server projections indicate cash reserves will reach a low of{" "}
              <strong>{formatCurrency(data.minimumProjectedBalance)}</strong> on{" "}
              <strong>{data.minimumBalanceDate}</strong>. Consider accelerating receivables or adjusting expenses.
            </span>
          </div>
        </div>
      )}

      {/* KPI Cards */}
      {data && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Starting Cash
            </span>
            <div className="text-2xl font-bold text-white mt-1">
              {formatCurrency(data.startingBalance)}
            </div>
            <p className="text-xs text-slate-500 mt-1">Current liquid reserves</p>
          </div>

          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Projected Ending Balance
            </span>
            <div
              className={`text-2xl font-bold mt-1 ${
                data.projectedEndingBalance >= data.startingBalance
                  ? "text-emerald-400"
                  : "text-rose-400"
              }`}
            >
              {formatCurrency(data.projectedEndingBalance)}
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Net delta: {formatCurrency(data.projectedEndingBalance - data.startingBalance)}
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Lowest Cash Point
            </span>
            <div
              className={`text-2xl font-bold mt-1 ${
                data.minimumProjectedBalance < 0 ? "text-rose-400" : "text-amber-400"
              }`}
            >
              {formatCurrency(data.minimumProjectedBalance)}
            </div>
            <p className="text-xs text-slate-500 mt-1">Expected on {data.minimumBalanceDate}</p>
          </div>

          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Forecast Horizon
            </span>
            <div className="text-2xl font-bold text-slate-100 mt-1">{data.days} Days</div>
            <p className="text-xs text-slate-500 mt-1">Daily simulation intervals</p>
          </div>
        </div>
      )}

      {/* Projection Chart */}
      <div className="p-6 bg-slate-900 border border-slate-800 rounded-2xl shadow-xl">
        <h3 className="text-base font-semibold text-white mb-1">
          {days}-Day Cash Projection Timeline
        </h3>
        <p className="text-xs text-slate-400 mb-6">
          Server-computed trajectory mapping future scheduled invoices, bills, and recurring rules
        </p>

        {isLoading ? (
          <div className="h-64 flex flex-col items-center justify-center text-slate-400 gap-3">
            <Loader2 className="w-6 h-6 animate-spin text-emerald-500" />
            <span className="text-xs">Computing deterministic cashflow curve...</span>
          </div>
        ) : error ? (
          <div className="p-6 text-center text-rose-400 text-sm">{error}</div>
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.timeline} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                <defs>
                  <linearGradient id="projColor" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
                <XAxis
                  dataKey="date"
                  stroke="#94a3b8"
                  fontSize={11}
                  tickLine={false}
                  tickFormatter={(str) => {
                    const d = new Date(str);
                    return `${d.getMonth() + 1}/${d.getDate()}`;
                  }}
                />
                <YAxis
                  stroke="#94a3b8"
                  fontSize={11}
                  tickLine={false}
                  tickFormatter={(val) => formatCompactPHP(Number(val))}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#020617",
                    borderColor: "#334155",
                    borderRadius: "0.75rem",
                    fontSize: "12px",
                  }}
                  formatter={(value: any) => [formatCurrency(Number(value)), "Projected Balance"]}
                />
                <Area
                  type="monotone"
                  dataKey="projectedBalance"
                  stroke="#10b981"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#projColor)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Scheduled Events / Timeline Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <h4 className="text-sm font-semibold text-white">Daily Milestone Breakdown</h4>
          <span className="text-xs text-slate-500">Days with scheduled events & settlements</span>
        </div>

        <div className="divide-y divide-slate-800/60 max-h-96 overflow-y-auto">
          {data?.timeline
            .filter((d) => d.events.length > 0 || d.netChange !== 0)
            .map((day) => (
              <div
                key={day.date}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-slate-800/30 transition-colors text-xs"
              >
                <div className="flex items-center space-x-3">
                  <span className="font-mono font-medium text-slate-400 bg-slate-950 px-2 py-1 rounded border border-slate-800">
                    {day.date}
                  </span>
                  <div className="space-y-0.5">
                    {day.events.length > 0 ? (
                      day.events.map((ev, idx) => (
                        <div key={idx} className="text-slate-200 font-medium">
                          • {ev}
                        </div>
                      ))
                    ) : (
                      <span className="text-slate-400">Regular Scheduled Activity</span>
                    )}
                  </div>
                </div>

                <div className="flex items-center space-x-4 self-end sm:self-auto">
                  <div className="text-right">
                    <span
                      className={`font-semibold ${
                        day.netChange > 0
                          ? "text-emerald-400"
                          : day.netChange < 0
                          ? "text-rose-400"
                          : "text-slate-400"
                      }`}
                    >
                      {day.netChange > 0 ? "+" : ""}
                      {formatCurrency(day.netChange)}
                    </span>
                    <div className="text-[10px] text-slate-500">Day Net</div>
                  </div>

                  <div className="text-right min-w-[90px]">
                    <span className="font-bold text-white">
                      {formatCurrency(day.projectedBalance)}
                    </span>
                    <div className="text-[10px] text-slate-500">Ending Balance</div>
                  </div>
                </div>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}
