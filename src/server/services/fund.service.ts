import prisma from "@/server/db/prisma";
import { AppError } from "@/server/lib/api-handler";
import { ledgerService } from "@/server/services/ledger.service";
import { CreateFundEntryInput } from "@/server/validators/fund.validator";
import { FUNDS, Fund, getFund } from "@/lib/funds";

/**
 * Simple fund tracking (Donation / Pickleball / Collection / Others).
 * Each fund is an INCOME category; entries are regular INFLOW ledger
 * transactions, so balances and the audit trail stay consistent.
 */
export class FundService {
  private requireFund(slug: string): Fund {
    const fund = getFund(slug);
    if (!fund) throw new AppError(`Unknown fund: ${slug}`, 404, "FUND_NOT_FOUND");
    return fund;
  }

  /** Find or create the category backing each fund for this user. */
  private async ensureCategories(userId: string) {
    const existing = await prisma.category.findMany({
      where: {
        name: { in: FUNDS.map((f) => f.categoryName) },
        type: "INCOME",
        OR: [{ userId }, { userId: null }],
      },
    });

    const map = new Map<string, string>();
    for (const fund of FUNDS) {
      // Prefer the user's own category over a global one
      const match =
        existing.find((c) => c.name === fund.categoryName && c.userId === userId) ??
        existing.find((c) => c.name === fund.categoryName);
      if (match) {
        map.set(fund.slug, match.id);
      } else {
        const created = await prisma.category.create({
          data: {
            userId,
            name: fund.categoryName,
            type: "INCOME",
            color: fund.color,
            icon: "wallet",
          },
        });
        map.set(fund.slug, created.id);
      }
    }
    return map;
  }

  /** Use the user's first active account, creating a Cash account if none exists. */
  private async ensureAccount(userId: string) {
    const account = await prisma.account.findFirst({
      where: { userId, isActive: true },
      orderBy: { createdAt: "asc" },
    });
    if (account) return account.id;

    const created = await prisma.account.create({
      data: { userId, name: "Cash on Hand", type: "CASH", currency: "PHP" },
    });
    return created.id;
  }

  /** Totals per fund plus the overall total. */
  async getSummary(userId: string) {
    const categories = await this.ensureCategories(userId);
    const grouped = await prisma.transaction.groupBy({
      by: ["categoryId"],
      where: {
        userId,
        type: "INFLOW",
        status: "POSTED",
        categoryId: { in: [...categories.values()] },
      },
      _sum: { amount: true },
      _count: { _all: true },
    });

    const funds = FUNDS.map((fund) => {
      const row = grouped.find((g) => g.categoryId === categories.get(fund.slug));
      return {
        slug: fund.slug,
        code: fund.code,
        label: fund.label,
        color: fund.color,
        total: Number(row?._sum.amount ?? 0),
        count: row?._count._all ?? 0,
      };
    });

    const overallTotal = funds.reduce((sum, f) => sum + f.total, 0);
    return { funds, overallTotal };
  }

  /** Entries and total for a single fund. */
  async getFundEntries(userId: string, slug: string) {
    const fund = this.requireFund(slug);
    const categoryId = (await this.ensureCategories(userId)).get(fund.slug)!;
    const where = { userId, categoryId, type: "INFLOW" as const, status: "POSTED" as const };

    const [entries, agg] = await Promise.all([
      prisma.transaction.findMany({
        where,
        orderBy: [{ date: "desc" }, { createdAt: "desc" }],
        take: 500,
        select: {
          id: true,
          amount: true,
          date: true,
          description: true,
          payeeOrPayer: true,
        },
      }),
      prisma.transaction.aggregate({ where, _sum: { amount: true }, _count: { _all: true } }),
    ]);

    return {
      fund: { slug: fund.slug, code: fund.code, label: fund.label, color: fund.color },
      total: Number(agg._sum.amount ?? 0),
      count: agg._count._all,
      entries: entries.map((e) => ({ ...e, amount: Number(e.amount) })),
    };
  }

  /** Record money received into a fund. */
  async addEntry(
    userId: string,
    slug: string,
    data: CreateFundEntryInput,
    ipAddress?: string | null,
    userAgent?: string | null
  ) {
    const fund = this.requireFund(slug);
    const categoryId = (await this.ensureCategories(userId)).get(fund.slug)!;
    const accountId = await this.ensureAccount(userId);

    return ledgerService.createTransaction(
      userId,
      {
        accountId,
        categoryId,
        type: "INFLOW",
        amount: data.amount,
        fee: 0,
        date: data.date,
        description: data.description?.trim() || fund.label,
        payeeOrPayer: data.payeeOrPayer?.trim() || null,
        status: "POSTED",
      },
      ipAddress,
      userAgent
    );
  }
}

export const fundService = new FundService();
