"use client";

import { useEffect, useState } from "react";
import {
  History,
  ShieldCheck,
  AlertCircle,
  Loader2,
  Filter,
  CheckCircle2,
  Calendar,
  Layers,
} from "lucide-react";
import { api } from "@/lib/api-client";

interface AuditLog {
  id: string;
  userId?: string | null;
  entity: string;
  entityId: string;
  action: "CREATE" | "UPDATE" | "DELETE" | "SETTLE" | "IMPORT";
  beforeJson?: any;
  afterJson?: any;
  ipAddress?: string | null;
  userAgent?: string | null;
  createdAt: string;
}

interface AuditResponse {
  logs: AuditLog[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export default function AuditLogsPage() {
  const [data, setData] = useState<AuditResponse | null>(null);
  const [entityFilter, setEntityFilter] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchLogs = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const query = new URLSearchParams();
      if (entityFilter) query.set("entity", entityFilter);
      const res = await api.get<AuditResponse>(`/api/v1/audit-logs?${query.toString()}`);
      setData(res);
    } catch (err: any) {
      setError(err.message || "Failed to load audit logs");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [entityFilter]);

  const getActionBadge = (action: string) => {
    switch (action) {
      case "CREATE":
        return "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20";
      case "SETTLE":
        return "bg-cyan-500/10 text-cyan-400 border border-cyan-500/20";
      case "UPDATE":
        return "bg-amber-500/10 text-amber-400 border border-amber-500/20";
      case "DELETE":
        return "bg-rose-500/10 text-rose-400 border border-rose-500/20";
      case "IMPORT":
        return "bg-purple-500/10 text-purple-400 border border-purple-500/20";
      default:
        return "bg-slate-800 text-slate-400";
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Security & Audit Trail</h1>
          <p className="text-sm text-slate-400">
            Immutable log of all financial mutations, settlements, imports, and state transitions
          </p>
        </div>

        {/* Entity Filter */}
        <div className="flex items-center gap-2">
          <select
            value={entityFilter}
            onChange={(e) => setEntityFilter(e.target.value)}
            className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-300 focus:outline-none focus:border-emerald-500"
          >
            <option value="">All Entities</option>
            <option value="TRANSACTION">Transactions</option>
            <option value="ACCOUNT">Accounts</option>
            <option value="INVOICE_BILL">Invoices & Bills</option>
            <option value="BUDGET">Budgets</option>
            <option value="RECURRING_RULE">Recurring Rules</option>
          </select>
        </div>
      </div>

      {/* Log Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        {isLoading ? (
          <div className="p-16 flex flex-col items-center justify-center text-slate-400 gap-3">
            <Loader2 className="w-6 h-6 animate-spin text-emerald-500" />
            <span className="text-xs">Querying system audit log records...</span>
          </div>
        ) : error ? (
          <div className="p-8 text-center text-rose-400 text-sm">{error}</div>
        ) : data?.logs?.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-sm">No audit records found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 uppercase tracking-wider font-semibold bg-slate-950/40">
                  <th className="py-3.5 px-4">Timestamp</th>
                  <th className="py-3.5 px-4">Action</th>
                  <th className="py-3.5 px-4">Entity Type</th>
                  <th className="py-3.5 px-4">Entity ID</th>
                  <th className="py-3.5 px-4">IP / Client Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-mono">
                {data?.logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3.5 px-4 text-slate-400 whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString("en-US", {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                        second: "2-digit",
                      })}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${getActionBadge(
                          log.action
                        )}`}
                      >
                        {log.action}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-200 font-semibold">{log.entity}</td>
                    <td className="py-3.5 px-4 text-slate-400 text-[11px] truncate max-w-xs">
                      {log.entityId}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500 text-[11px] whitespace-nowrap">
                      {log.ipAddress || "system"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
