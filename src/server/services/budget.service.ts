import prisma from "@/server/db/prisma";
import { Prisma } from "@prisma/client";
import { AppError } from "@/server/lib/api-handler";
import { auditService } from "./audit.service";
import {
  CreateBudgetInput,
  UpdateBudgetInput,
  BudgetQueryInput,
} from "@/server/validators/budget.validator";

export interface BudgetStatusDTO {
  id: string;
  categoryId: string;
  categoryName: string;
  categoryColor: string | null;
  period: string;
  startDate: Date;
  endDate: Date;
  budgetAmount: number;
  actualSpend: number;
  remaining: number;
  percentageUsed: number;
  isOverBudget: boolean;
  variance: number;
}

export class BudgetService {
  /**
   * Retrieves budgets and computes actual spend vs budget server-side.
   * Zero calculation needed on the client.
   */
  async getBudgetsWithActuals(
    userId: string,
    filter: BudgetQueryInput
  ): Promise<{ budgets: BudgetStatusDTO[]; totalBudget: number; totalActualSpend: number }> {
    const now = new Date();
    const year = filter.year || now.getFullYear();
    const month = filter.month || now.getMonth() + 1;

    // Default to current month window if not specified
    const startOfMonth = new Date(Date.UTC(year, month - 1, 1));
    const endOfMonth = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999));

    const where: Prisma.BudgetWhereInput = {
      userId,
      ...(filter.period ? { period: filter.period } : {}),
      startDate: { lte: endOfMonth },
      endDate: { gte: startOfMonth },
    };

    const budgets = await prisma.budget.findMany({
      where,
      include: {
        category: true,
      },
      orderBy: { amount: "desc" },
    });

    let totalBudget = 0;
    let totalActualSpend = 0;

    const result: BudgetStatusDTO[] = await Promise.all(
      budgets.map(async (b) => {
        // Aggregate actual OUTFLOW spend for this category in the budget date range
        const spendAggregation = await prisma.transaction.aggregate({
          where: {
            userId,
            categoryId: b.categoryId,
            type: "OUTFLOW",
            status: "POSTED",
            date: {
              gte: b.startDate,
              lte: b.endDate,
            },
          },
          _sum: {
            amount: true,
            fee: true,
          },
        });

        const spendSum = spendAggregation._sum.amount
          ? Number(spendAggregation._sum.amount) + Number(spendAggregation._sum.fee || 0)
          : 0;
        const budgetLimit = Number(b.amount);
        const remaining = Number((budgetLimit - spendSum).toFixed(2));
        const percentageUsed = budgetLimit > 0 ? Number(((spendSum / budgetLimit) * 100).toFixed(1)) : 0;
        const isOverBudget = spendSum > budgetLimit;
        const variance = Number((budgetLimit - spendSum).toFixed(2));

        totalBudget += budgetLimit;
        totalActualSpend += spendSum;

        return {
          id: b.id,
          categoryId: b.categoryId,
          categoryName: b.category.name,
          categoryColor: b.category.color,
          period: b.period,
          startDate: b.startDate,
          endDate: b.endDate,
          budgetAmount: budgetLimit,
          actualSpend: Number(spendSum.toFixed(2)),
          remaining,
          percentageUsed,
          isOverBudget,
          variance,
        };
      })
    );

    return {
      budgets: result,
      totalBudget: Number(totalBudget.toFixed(2)),
      totalActualSpend: Number(totalActualSpend.toFixed(2)),
    };
  }

  async createBudget(
    userId: string,
    input: CreateBudgetInput,
    meta?: { ipAddress?: string; userAgent?: string }
  ) {
    const category = await prisma.category.findFirst({
      where: { id: input.categoryId, OR: [{ userId }, { userId: null }] },
    });

    if (!category) {
      throw new AppError("Category not found", 404, "CATEGORY_NOT_FOUND");
    }

    const amountDec = new Prisma.Decimal(input.amount.toFixed(2));

    const budget = await prisma.$transaction(async (tx) => {
      const created = await tx.budget.create({
        data: {
          userId,
          categoryId: input.categoryId,
          amount: amountDec,
          period: input.period,
          startDate: input.startDate,
          endDate: input.endDate,
        },
        include: { category: true },
      });

      await auditService.log({
        userId,
        entity: "BUDGET",
        entityId: created.id,
        action: "CREATE",
        afterJson: created,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        tx,
      });

      return created;
    });

    return {
      ...budget,
      amount: Number(budget.amount),
    };
  }

  async updateBudget(
    userId: string,
    id: string,
    input: UpdateBudgetInput,
    meta?: { ipAddress?: string; userAgent?: string }
  ) {
    return await prisma.$transaction(async (tx) => {
      const existing = await tx.budget.findFirst({
        where: { id, userId },
      });

      if (!existing) {
        throw new AppError("Budget not found", 404, "NOT_FOUND");
      }

      const updated = await tx.budget.update({
        where: { id },
        data: {
          ...(input.amount ? { amount: new Prisma.Decimal(input.amount.toFixed(2)) } : {}),
          ...(input.period ? { period: input.period } : {}),
          ...(input.startDate ? { startDate: input.startDate } : {}),
          ...(input.endDate ? { endDate: input.endDate } : {}),
        },
        include: { category: true },
      });

      await auditService.log({
        userId,
        entity: "BUDGET",
        entityId: id,
        action: "UPDATE",
        beforeJson: existing,
        afterJson: updated,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        tx,
      });

      return {
        ...updated,
        amount: Number(updated.amount),
      };
    });
  }

  async deleteBudget(
    userId: string,
    id: string,
    meta?: { ipAddress?: string; userAgent?: string }
  ) {
    return await prisma.$transaction(async (tx) => {
      const existing = await tx.budget.findFirst({
        where: { id, userId },
      });

      if (!existing) {
        throw new AppError("Budget not found", 404, "NOT_FOUND");
      }

      await tx.budget.delete({ where: { id } });

      await auditService.log({
        userId,
        entity: "BUDGET",
        entityId: id,
        action: "DELETE",
        beforeJson: existing,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        tx,
      });

      return { id, message: "Budget deleted successfully" };
    });
  }
}

export const budgetService = new BudgetService();
