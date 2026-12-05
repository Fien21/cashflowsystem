"use client";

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
} from "lucide-react";
import { FUNDS } from "@/lib/funds";

const FUND_ICONS = {
  donation: HandHeart,
  pickleball: Trophy,
  collection: Coins,
  others: Package,
} as const;

const navCls = (isActive: boolean) =>
  `flex items-center space-x-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors border ${
    isActive
      ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20 font-semibold"
      : "border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/60"
  }`;

export function Sidebar() {
  const pathname = usePathname();
  const { data: session } = useSession();

  return (
    <aside className="w-64 bg-slate-900/90 border-r border-slate-800 flex flex-col shrink-0 min-h-screen">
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

      {/* Navigation Links: 01-04 funds, then Overall Total */}
      <nav className="flex-1 p-4 space-y-1">
        {FUNDS.map((fund) => {
          const href = `/dashboard/funds/${fund.slug}`;
          const Icon = FUND_ICONS[fund.slug];
          return (
            <Link key={fund.slug} href={href} className={navCls(pathname.startsWith(href))}>
              <Icon className="w-4 h-4 shrink-0" />
              <span>
                <span className="font-mono text-xs text-slate-500 mr-1.5">{fund.code}</span>
                {fund.label}
              </span>
            </Link>
          );
        })}

        <div className="pt-3 mt-3 border-t border-slate-800">
          <Link href="/dashboard" className={navCls(pathname === "/dashboard")}>
            <Sigma className="w-4 h-4 shrink-0" />
            <span>Overall Total</span>
          </Link>
        </div>
      </nav>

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
    </aside>
  );
}
