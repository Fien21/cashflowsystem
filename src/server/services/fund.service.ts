import { Prisma } from "@prisma/client";
import prisma from "@/server/db/prisma";
import { AppError } from "@/server/lib/api-handler";
import { ledgerService } from "@/server/services/ledger.service";
import { CreateFundEntryInput } from "@/server/validators/fund.validator";
import { FUNDS, Fund, FundSlug, getFund } from "@/lib/funds";

interface ResolvedFundCategories {
  /** Primary category ID used when recording new entries for a fund */
  primaryBySlug: Map<FundSlug, string>;
  /** All matching category IDs for a fund (guards against any duplicate category rows) */
  allIdsBySlug: Map<FundSlug, string[]>;
  /** Reverse lookup from categoryId -> Fund */
  fundByCategoryId: Map<string, Fund>;
}

/**
 * Simple fund tracking (01 Donation / 02 Pickleball / 03 Collection / 04 Others).
 * Each fund maps to an INCOME category; entries are regular INFLOW ledger
 * transactions so account balances, CSV exports, and audit logs stay consistent.
 */
export class FundService {
  private requireFund(slug: string): Fund {
    const fund = getFund(slug);
    if (!fund) throw new AppError(`Unknown fund: ${slug}`, 404, "FUND_NOT_FOUND");
    return fund;
  }

  /** Find or create the category backing each fund for this user. */
  private async ensureCategories(userId: string): Promise<ResolvedFundCategories> {
    const existing = await prisma.category.findMany({
      where: {
        name: { in: FUNDS.map((f) => f.categoryName) },
        type: "INCOME",
        OR: [{ userId }, { userId: null }],
      },
      orderBy: { createdAt: "asc" },
    });

    const primaryBySlug = new Map<FundSlug, string>();
    const allIdsBySlug = new Map<FundSlug, string[]>();
    const fundByCategoryId = new Map<string, Fund>();

    for (const fund of FUNDS) {
      const userOwned = existing.filter(
        (c) => c.name.toLowerCase() === fund.categoryName.toLowerCase() && c.userId === userId
      );
      const globalMatches = existing.filter(
        (c) => c.name.toLowerCase() === fund.categoryName.toLowerCase() && c.userId === null
      );
      const matches = [...userOwned, ...globalMatches];

      if (matches.length > 0) {
        const ids = matches.map((m) => m.id);
        primaryBySlug.set(fund.slug, ids[0]);
        allIdsBySlug.set(fund.slug, ids);
        for (const id of ids) fundByCategoryId.set(id, fund);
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
        primaryBySlug.set(fund.slug, created.id);
        allIdsBySlug.set(fund.slug, [created.id]);
        fundByCategoryId.set(created.id, fund);
      }
    }

    return { primaryBySlug, allIdsBySlug, fundByCategoryId };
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

  /** Totals per fund, overall total (exact Decimal math), and recent entries across all funds. */
  async getSummary(userId: string) {
    const { allIdsBySlug, fundByCategoryId } = await this.ensureCategories(userId);
    const allCategoryIds = [...fundByCategoryId.keys()];

    const baseWhere: Prisma.TransactionWhereInput = {
      userId,
      type: "INFLOW",
      status: "POSTED",
      categoryId: { in: allCategoryIds },
    };

    const [grouped, recent] = await Promise.all([
      prisma.transaction.groupBy({
        by: ["categoryId"],
        where: baseWhere,
        _sum: { amount: true },
        _count: { _all: true },
      }),
      prisma.transaction.findMany({
        where: baseWhere,
        orderBy: [{ date: "desc" }, { createdAt: "desc" }],
        take: 10,
        select: {
          id: true,
          categoryId: true,
          amount: true,
          date: true,
          description: true,
          payeeOrPayer: true,
        },
      }),
    ]);

    let overallDec = new Prisma.Decimal(0);
    let overallCount = 0;

    const rawFunds = FUNDS.map((fund) => {
      const ids = new Set(allIdsBySlug.get(fund.slug) ?? []);
      let fundDec = new Prisma.Decimal(0);
      let count = 0;

      for (const row of grouped) {
        if (row.categoryId && ids.has(row.categoryId)) {
          fundDec = fundDec.plus(row._sum.amount ?? 0);
          count += row._count._all;
        }
      }

      overallDec = overallDec.plus(fundDec);
      overallCount += count;

      return {
        slug: fund.slug,
        code: fund.code,
        label: fund.label,
        color: fund.color,
        decimalTotal: fundDec,
        total: fundDec.toNumber(),
        count,
      };
    });

    const overallTotal = overallDec.toNumber();

    const funds = rawFunds.map(({ decimalTotal, ...rest }) => ({
      ...rest,
      percentage: overallDec.gt(0)
        ? Number(decimalTotal.mul(100).div(overallDec).toFixed(1))
        : 0,
    }));

    const recentEntries = recent.map((entry) => {
      const fund = (entry.categoryId && fundByCategoryId.get(entry.categoryId)) || FUNDS[0];
      return {
        id: entry.id,
        fundSlug: fund.slug,
        fundCode: fund.code,
        fundLabel: fund.label,
        fundColor: fund.color,
        amount: Number(entry.amount),
        date: entry.date,
        description: entry.description,
        payeeOrPayer: entry.payeeOrPayer,
      };
    });

    return { funds, overallTotal, overallCount, recentEntries };
  }

  /** Entries and total for a single fund. */
  async getFundEntries(userId: string, slug: string) {
    const fund = this.requireFund(slug);
    const { allIdsBySlug } = await this.ensureCategories(userId);
    const categoryIds = allIdsBySlug.get(fund.slug) ?? [];

    const where: Prisma.TransactionWhereInput = {
      userId,
      categoryId: { in: categoryIds },
      type: "INFLOW",
      status: "POSTED",
    };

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
      prisma.transaction.aggregate({
        where,
        _sum: { amount: true },
        _count: { _all: true },
      }),
    ]);

    const totalDec = agg._sum.amount ?? new Prisma.Decimal(0);

    return {
      fund: { slug: fund.slug, code: fund.code, label: fund.label, color: fund.color },
      total: totalDec.toNumber(),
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
    const { primaryBySlug } = await this.ensureCategories(userId);
    const categoryId = primaryBySlug.get(fund.slug)!;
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
