import prisma from "@/server/db/prisma";
import { Frequency } from "@prisma/client";

export interface CashflowSummaryDTO {
  totalCashPosition: number;
  currentMonthInflow: number;
  currentMonthOutflow: number;
  currentMonthNet: number;
  monthlyBurnRate: number;
  runwayMonths: number | null; // null means infinite/profitable
  totalReceivablesPending: number;
  totalPayablesPending: number;
  historicalTrend: {
    month: string;
    inflow: number;
    outflow: number;
    net: number;
  }[];
  expenseCategoryBreakdown: {
    name: string;
    color: string;
    amount: number;
    percentage: number;
  }[];
  recentTransactions: any[];
}

export interface ForecastDayDTO {
  date: string;
  projectedBalance: number;
  scheduledInflow: number;
  scheduledOutflow: number;
  netChange: number;
  events: string[];
}

export interface ForecastResultDTO {
  days: number;
  startingBalance: number;
  projectedEndingBalance: number;
  minimumProjectedBalance: number;
  minimumBalanceDate: string;
  hasDeficitRisk: boolean;
  timeline: ForecastDayDTO[];
}

export class ForecastService {
  /**
   * Comprehensive Server-Side Financial Metrics calculation
   */
  async getSummaryMetrics(userId: string): Promise<CashflowSummaryDTO> {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();

    const startOfMonth = new Date(Date.UTC(currentYear, currentMonth, 1));
    const endOfMonth = new Date(Date.UTC(currentYear, currentMonth + 1, 0, 23, 59, 59, 999));

    // 1. Calculate Total Cash Position (Assets - Credit Liabilities)
    const accounts = await prisma.account.findMany({
      where: { userId, isActive: true },
    });

    let totalCashPosition = 0;
    accounts.forEach((acc) => {
      const bal = Number(acc.balance);
      if (acc.type === "CREDIT_CARD") {
        totalCashPosition -= bal;
      } else {
        totalCashPosition += bal;
      }
    });

    // 2. Current Month Transactions
    const currentMonthTransactions = await prisma.transaction.findMany({
      where: {
        userId,
        status: "POSTED",
        date: { gte: startOfMonth, lte: endOfMonth },
      },
    });

    let currentMonthInflow = 0;
    let currentMonthOutflow = 0;

    currentMonthTransactions.forEach((tx) => {
      const amount = Number(tx.amount);
      const fee = Number(tx.fee);
      if (tx.type === "INFLOW") {
        currentMonthInflow += amount - fee;
      } else if (tx.type === "OUTFLOW") {
        currentMonthOutflow += amount + fee;
      }
    });

    const currentMonthNet = currentMonthInflow - currentMonthOutflow;

    // 3. Historical 6-Month Trend & Burn Rate Calculation
    const sixMonthsAgo = new Date(Date.UTC(currentYear, currentMonth - 5, 1));
    const pastTransactions = await prisma.transaction.findMany({
      where: {
        userId,
        status: "POSTED",
        date: { gte: sixMonthsAgo, lte: endOfMonth },
      },
      include: { category: true },
    });

    const monthBuckets: Record<string, { inflow: number; outflow: number }> = {};
    for (let i = 5; i >= 0; i--) {
      const d = new Date(Date.UTC(currentYear, currentMonth - i, 1));
      const key = d.toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
      monthBuckets[key] = { inflow: 0, outflow: 0 };
    }

    const categoryExpenseMap: Record<string, { name: string; color: string; amount: number }> = {};
    let totalExpenseForBreakdown = 0;

    pastTransactions.forEach((tx) => {
      const txDate = new Date(tx.date);
      const key = txDate.toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
      const amount = Number(tx.amount);
      const fee = Number(tx.fee);

      if (monthBuckets[key]) {
        if (tx.type === "INFLOW") {
          monthBuckets[key].inflow += amount - fee;
        } else if (tx.type === "OUTFLOW") {
          monthBuckets[key].outflow += amount + fee;
        }
      }

      // Group current month expenses by category for breakdown
      if (tx.type === "OUTFLOW" && txDate >= startOfMonth && txDate <= endOfMonth) {
        const catName = tx.category?.name || "Uncategorized";
        const catColor = tx.category?.color || "#94a3b8";
        const total = amount + fee;
        totalExpenseForBreakdown += total;

        if (!categoryExpenseMap[catName]) {
          categoryExpenseMap[catName] = { name: catName, color: catColor, amount: 0 };
        }
        categoryExpenseMap[catName].amount += total;
      }
    });

    const historicalTrend = Object.entries(monthBuckets).map(([month, data]) => ({
      month,
      inflow: Number(data.inflow.toFixed(2)),
      outflow: Number(data.outflow.toFixed(2)),
      net: Number((data.inflow - data.outflow).toFixed(2)),
    }));

    // Burn rate calculation: average outflow over last 3 full completed months
    const completedMonthsData = historicalTrend.slice(0, 5); // Exclude partial current month
    const recent3 = completedMonthsData.slice(-3);
    const sumOutflow = recent3.reduce((acc, m) => acc + m.outflow, 0);
    const monthlyBurnRate = recent3.length > 0 ? Number((sumOutflow / recent3.length).toFixed(2)) : currentMonthOutflow;

    // Runway calculation
    let runwayMonths: number | null = null;
    if (monthlyBurnRate > 0) {
      const rawRunway = totalCashPosition / monthlyBurnRate;
      runwayMonths = rawRunway > 0 ? Number(rawRunway.toFixed(1)) : 0;
    }

    // Category breakdown
    const expenseCategoryBreakdown = Object.values(categoryExpenseMap)
      .map((item) => ({
        name: item.name,
        color: item.color,
        amount: Number(item.amount.toFixed(2)),
        percentage:
          totalExpenseForBreakdown > 0
            ? Number(((item.amount / totalExpenseForBreakdown) * 100).toFixed(1))
            : 0,
      }))
      .sort((a, b) => b.amount - a.amount);

    // 4. Pending AR & AP
    const pendingInvoicesBills = await prisma.invoiceOrBill.findMany({
      where: {
        userId,
        status: { in: ["PENDING", "OVERDUE"] },
      },
    });

    let totalReceivablesPending = 0;
    let totalPayablesPending = 0;
    pendingInvoicesBills.forEach((item) => {
      const amt = Number(item.amount);
      if (item.type === "INVOICE") {
        totalReceivablesPending += amt;
      } else {
        totalPayablesPending += amt;
      }
    });

    // 5. Recent 5 transactions
    const recentTransactions = await prisma.transaction.findMany({
      where: { userId },
      include: {
        account: { select: { name: true } },
        category: { select: { name: true, color: true } },
      },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      take: 6,
    });

    return {
      totalCashPosition: Number(totalCashPosition.toFixed(2)),
      currentMonthInflow: Number(currentMonthInflow.toFixed(2)),
      currentMonthOutflow: Number(currentMonthOutflow.toFixed(2)),
      currentMonthNet: Number(currentMonthNet.toFixed(2)),
      monthlyBurnRate,
      runwayMonths,
      totalReceivablesPending: Number(totalReceivablesPending.toFixed(2)),
      totalPayablesPending: Number(totalPayablesPending.toFixed(2)),
      historicalTrend,
      expenseCategoryBreakdown,
      recentTransactions: recentTransactions.map((tx) => ({
        ...tx,
        amount: Number(tx.amount),
        fee: Number(tx.fee),
      })),
    };
  }

  /**
   * Cashflow Projections Engine (30/60/90 Days)
   * Combines current cash position, active recurring transactions,
   * and pending AR/AP due dates into a deterministic timeline.
   */
  async getForecast(userId: string, projectionDays: number = 30): Promise<ForecastResultDTO> {
    const days = Math.min(180, Math.max(7, projectionDays));
    const now = new Date();
    const today = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));

    // 1. Get current starting cash position
    const accounts = await prisma.account.findMany({
      where: { userId, isActive: true },
    });

    let startingBalance = 0;
    accounts.forEach((acc) => {
      const bal = Number(acc.balance);
      if (acc.type === "CREDIT_CARD") {
        startingBalance -= bal;
      } else {
        startingBalance += bal;
      }
    });

    // 2. Load active recurring rules
    const recurringRules = await prisma.recurringRule.findMany({
      where: { userId, isActive: true },
    });

    // 3. Load pending invoices & bills
    const pendingItems = await prisma.invoiceOrBill.findMany({
      where: {
        userId,
        status: { in: ["PENDING", "OVERDUE"] },
      },
    });

    // 4. Map recurring occurrences across future projection window
    const maxFutureDate = new Date(today);
    maxFutureDate.setDate(maxFutureDate.getDate() + days);

    // Schedule map: "YYYY-MM-DD" -> { inflow, outflow, events }
    const scheduleByDate: Record<
      string,
      { inflow: number; outflow: number; events: string[] }
    > = {};

    for (let i = 0; i <= days; i++) {
      const targetDate = new Date(today);
      targetDate.setDate(targetDate.getDate() + i);
      const dateKey = targetDate.toISOString().split("T")[0];
      scheduleByDate[dateKey] = { inflow: 0, outflow: 0, events: [] };
    }

    // Accrue Pending Invoices and Bills
    pendingItems.forEach((item) => {
      const due = new Date(item.dueDate);
      const dueKey = due < today ? today.toISOString().split("T")[0] : due.toISOString().split("T")[0];

      if (scheduleByDate[dueKey]) {
        const amt = Number(item.amount);
        if (item.type === "INVOICE") {
          scheduleByDate[dueKey].inflow += amt;
          scheduleByDate[dueKey].events.push(`AR: ${item.counterparty} (₱${amt.toLocaleString()})`);
        } else {
          scheduleByDate[dueKey].outflow += amt;
          scheduleByDate[dueKey].events.push(`AP: ${item.counterparty} (₱${amt.toLocaleString()})`);
        }
      }
    });

    // Project recurring rules forward
    recurringRules.forEach((rule) => {
      let nextDue = new Date(rule.nextDueDate);
      const amt = Number(rule.amount);

      while (nextDue <= maxFutureDate) {
        if (nextDue >= today) {
          const dateKey = nextDue.toISOString().split("T")[0];
          if (scheduleByDate[dateKey]) {
            if (rule.type === "INFLOW") {
              scheduleByDate[dateKey].inflow += amt;
              scheduleByDate[dateKey].events.push(`Rec Inflow: ${rule.description} (₱${amt.toLocaleString()})`);
            } else if (rule.type === "OUTFLOW") {
              scheduleByDate[dateKey].outflow += amt;
              scheduleByDate[dateKey].events.push(`Rec Outflow: ${rule.description} (₱${amt.toLocaleString()})`);
            }
          }
        }

        // Advance to next interval
        nextDue = this.advanceDate(nextDue, rule.frequency, rule.interval);
        if (rule.endDate && nextDue > rule.endDate) {
          break;
        }
      }
    });

    // 5. Construct daily timeline and track minimum balance
    let currentProjectedBalance = startingBalance;
    let minProjectedBalance = startingBalance;
    let minBalanceDate = today.toISOString().split("T")[0];

    const timeline: ForecastDayDTO[] = [];

    for (let i = 0; i <= days; i++) {
      const targetDate = new Date(today);
      targetDate.setDate(targetDate.getDate() + i);
      const dateKey = targetDate.toISOString().split("T")[0];

      const daySchedule = scheduleByDate[dateKey] || { inflow: 0, outflow: 0, events: [] };
      const netChange = daySchedule.inflow - daySchedule.outflow;
      currentProjectedBalance += netChange;

      if (currentProjectedBalance < minProjectedBalance) {
        minProjectedBalance = currentProjectedBalance;
        minBalanceDate = dateKey;
      }

      timeline.push({
        date: dateKey,
        projectedBalance: Number(currentProjectedBalance.toFixed(2)),
        scheduledInflow: Number(daySchedule.inflow.toFixed(2)),
        scheduledOutflow: Number(daySchedule.outflow.toFixed(2)),
        netChange: Number(netChange.toFixed(2)),
        events: daySchedule.events,
      });
    }

    return {
      days,
      startingBalance: Number(startingBalance.toFixed(2)),
      projectedEndingBalance: Number(currentProjectedBalance.toFixed(2)),
      minimumProjectedBalance: Number(minProjectedBalance.toFixed(2)),
      minimumBalanceDate: minBalanceDate,
      hasDeficitRisk: minProjectedBalance < 0,
      timeline,
    };
  }

  private advanceDate(date: Date, frequency: Frequency, interval: number = 1): Date {
    const next = new Date(date);
    switch (frequency) {
      case "DAILY":
        next.setDate(next.getDate() + interval);
        break;
      case "WEEKLY":
        next.setDate(next.getDate() + 7 * interval);
        break;
      case "BIWEEKLY":
        next.setDate(next.getDate() + 14 * interval);
        break;
      case "MONTHLY":
        next.setMonth(next.getMonth() + interval);
        break;
      case "QUARTERLY":
        next.setMonth(next.getMonth() + 3 * interval);
        break;
      case "ANNUALLY":
        next.setFullYear(next.getFullYear() + interval);
        break;
      default:
        next.setMonth(next.getMonth() + 1);
    }
    return next;
  }
}

export const forecastService = new ForecastService();
