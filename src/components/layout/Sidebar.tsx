"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import {
  HandHeart,
  Trophy,
  Coins,
  Package,
  Sigma,
  LogOut,
  ShieldCheck,
  Menu,
  X,
} from "lucide-react";
import { FUNDS } from "@/lib/funds";
import { api } from "@/lib/api-client";
import { formatPHP } from "@/lib/formatters";

const FUND_ICONS = {
  donation: HandHeart,
  pickleball: Trophy,
  collection: Coins,
  others: Package,
} as const;

const navCls = (isActive: boolean) =>
  `flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors border ${
    isActive
      ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20 font-semibold"
      : "border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/60"
  }`;

export function Sidebar() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [overallTotal, setOverallTotal] = useState<number | null>(null);

  const refreshTotal = useCallback(async () => {
    try {
      const summary = await api.get<{ overallTotal: number }>("/api/v1/funds");
      setOverallTotal(summary.overallTotal);
    } catch {
      // Non-blocking in sidebar
    }
  }, []);

  useEffect(() => {
    refreshTotal();
    const onUpdate = () => refreshTotal();
    window.addEventListener("funds-updated", onUpdate);
    return () => window.removeEventListener("funds-updated", onUpdate);
  }, [refreshTotal]);

  const navContent = (onNavigate?: () => void) => (
    <>
      <nav className="flex-1 p-4 space-y-1">
        {FUNDS.map((fund) => {
          const href = `/dashboard/funds/${fund.slug}`;
          const Icon = FUND_ICONS[fund.slug];
          const isActive = pathname.startsWith(href);
          return (
            <Link
              key={fund.slug}
              href={href}
              onClick={onNavigate}
              className={navCls(isActive)}
            >
              <span className="flex items-center space-x-3">
                <Icon className="w-4 h-4 shrink-0" />
                <span>
                  <span className="font-mono text-xs text-slate-500 mr-1.5">
                    {fund.code}
                  </span>
                  {fund.label}
                </span>
              </span>
            </Link>
          );
        })}

        <div className="pt-3 mt-3 border-t border-slate-800">
          <Link
            href="/dashboard"
            onClick={onNavigate}
            className={navCls(pathname === "/dashboard")}
          >
            <span className="flex items-center space-x-3">
              <Sigma className="w-4 h-4 shrink-0" />
              <span>Overall Total</span>
            </span>
          </Link>
        </div>
      </nav>

      {/* Live Overall Total Card */}
      {overallTotal !== null && (
        <div className="mx-4 mb-3 rounded-xl border border-slate-800 bg-slate-950/70 px-3.5 py-2.5">
          <div className="text-[11px] uppercase tracking-wider text-slate-500 font-medium">
            Overall Total
          </div>
          <div className="text-base font-bold font-mono text-emerald-400 truncate">
            {formatPHP(overallTotal)}
          </div>
        </div>
      )}

      {/* User Footer & Logout */}
      <div className="p-4 border-t border-slate-800 bg-slate-950/60 space-y-3">
        <div className="flex items-center space-x-3 px-1">
          <div className="w-9 h-9 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-xs shrink-0">
            {session?.user?.name ? session.user.name.charAt(0).toUpperCase() : "U"}
          </div>
          <div className="truncate flex-1">
            <p className="text-sm font-semibold text-slate-200 truncate leading-snug">
              {session?.user?.name || "Account User"}
            </p>
            <p className="text-xs text-slate-400 truncate">
              {session?.user?.email || "user@organization.ph"}
            </p>
          </div>
        </div>

        <button
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="w-full flex items-center justify-center gap-2 py-2.5 px-3 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 hover:text-rose-300 border border-rose-500/20 hover:border-rose-500/40 rounded-xl text-xs font-semibold transition-all cursor-pointer shadow-sm"
        >
          <LogOut className="w-4 h-4" />
          <span>Log Out</span>
        </button>
      </div>
    </>
  );

  return (
    <>
      {/* Mobile Header Bar */}
      <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 bg-slate-900/95 backdrop-blur border-b border-slate-800">
        <div className="flex items-center space-x-2.5">
          <div className="w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center text-slate-950 font-bold text-sm shadow-lg shadow-emerald-500/20">
            CF
          </div>
          <div>
            <div className="font-semibold text-slate-100 text-sm leading-tight">
              Cashflow System
            </div>
            <div className="text-[11px] text-emerald-400 flex items-center gap-1 font-mono">
              <ShieldCheck className="w-3 h-3" /> Core Ledger v1.0
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          className="p-2 rounded-lg border border-slate-800 text-slate-300 hover:bg-slate-800"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-40 flex">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-50 w-64 max-w-[80vw] bg-slate-900 border-r border-slate-800 flex flex-col min-h-full">
            <div className="p-5 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-9 h-9 rounded-lg bg-emerald-500 flex items-center justify-center text-slate-950 font-bold shadow-lg shadow-emerald-500/20">
                  CF
                </div>
                <div>
                  <h1 className="font-semibold text-slate-100 text-sm tracking-tight">
                    Cashflow System
                  </h1>
                  <span className="text-xs text-emerald-400 flex items-center gap-1 font-mono">
                    <ShieldCheck className="w-3 h-3" /> Core Ledger v1.0
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {navContent(() => setMobileOpen(false))}
          </aside>
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 bg-slate-900/90 border-r border-slate-800 flex-col shrink-0 min-h-screen">
        {/* Brand Header */}
        <div className="p-6 border-b border-slate-800 flex items-center space-x-3">
          <div className="w-9 h-9 rounded-lg bg-emerald-500 flex items-center justify-center text-slate-950 font-bold shadow-lg shadow-emerald-500/20">
            CF
          </div>
          <div>
            <h1 className="font-semibold text-slate-100 text-sm tracking-tight">
              Cashflow System
            </h1>
            <span className="text-xs text-emerald-400 flex items-center gap-1 font-mono">
              <ShieldCheck className="w-3 h-3" /> Core Ledger v1.0
            </span>
          </div>
        </div>

        {navContent()}
      </aside>
    </>
  );
}
