import prisma from "@/server/db/prisma";
import { Frequency, Prisma, TransactionType } from "@prisma/client";
import { AppError } from "@/server/lib/api-handler";
import { auditService } from "./audit.service";
import {
  CreateRecurringRuleInput,
  UpdateRecurringRuleInput,
} from "@/server/validators/recurring.validator";

export class RecurringService {
  /**
   * Financial calendar date incrementer for recurring schedules
   */
  public calculateNextDueDate(
    currentDate: Date,
    frequency: Frequency,
    interval: number = 1
  ): Date {
    const next = new Date(currentDate);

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

  async getRecurringRules(userId: string) {
    const rules = await prisma.recurringRule.findMany({
      where: { userId },
      include: {
        account: { select: { id: true, name: true, currency: true } },
        category: { select: { id: true, name: true, color: true } },
      },
      orderBy: [{ isActive: "desc" }, { nextDueDate: "asc" }],
    });

    return rules.map((r) => ({
      ...r,
      amount: Number(r.amount),
    }));
  }

  async createRecurringRule(
    userId: string,
    input: CreateRecurringRuleInput,
    meta?: { ipAddress?: string; userAgent?: string }
  ) {
    const account = await prisma.account.findFirst({
      where: { id: input.accountId, userId, isActive: true },
    });

    if (!account) {
      throw new AppError("Account not found or inactive", 404, "ACCOUNT_NOT_FOUND");
    }

    const amountDec = new Prisma.Decimal(input.amount.toFixed(2));
    const nextDueDate = input.startDate;

    return await prisma.$transaction(async (tx) => {
      const created = await tx.recurringRule.create({
        data: {
          userId,
          accountId: input.accountId,
          categoryId: input.categoryId || null,
          type: input.type,
          amount: amountDec,
          frequency: input.frequency,
          interval: input.interval,
          startDate: input.startDate,
          endDate: input.endDate || null,
          nextDueDate,
          description: input.description.trim(),
          payeeOrPayer: input.payeeOrPayer?.trim() || null,
          isActive: true,
        },
        include: { account: true, category: true },
      });

      await auditService.log({
        userId,
        entity: "RECURRING_RULE",
        entityId: created.id,
        action: "CREATE",
        afterJson: created,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        tx,
      });

      return {
        ...created,
        amount: Number(created.amount),
      };
    });
  }

  async updateRecurringRule(
    userId: string,
    id: string,
    input: UpdateRecurringRuleInput,
    meta?: { ipAddress?: string; userAgent?: string }
  ) {
    return await prisma.$transaction(async (tx) => {
      const existing = await tx.recurringRule.findFirst({
        where: { id, userId },
      });

      if (!existing) {
        throw new AppError("Recurring rule not found", 404, "NOT_FOUND");
      }

      const updated = await tx.recurringRule.update({
        where: { id },
        data: {
          accountId: input.accountId || existing.accountId,
          categoryId: input.categoryId !== undefined ? input.categoryId : existing.categoryId,
          type: input.type || existing.type,
          amount: input.amount ? new Prisma.Decimal(input.amount.toFixed(2)) : existing.amount,
          frequency: input.frequency || existing.frequency,
          interval: input.interval || existing.interval,
          startDate: input.startDate || existing.startDate,
          endDate: input.endDate !== undefined ? input.endDate : existing.endDate,
          nextDueDate: input.nextDueDate || existing.nextDueDate,
          description: input.description?.trim() || existing.description,
          payeeOrPayer: input.payeeOrPayer !== undefined ? input.payeeOrPayer?.trim() : existing.payeeOrPayer,
          isActive: input.isActive !== undefined ? input.isActive : existing.isActive,
        },
        include: { account: true, category: true },
      });

      await auditService.log({
        userId,
        entity: "RECURRING_RULE",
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

  async deleteRecurringRule(
    userId: string,
    id: string,
    meta?: { ipAddress?: string; userAgent?: string }
  ) {
    return await prisma.$transaction(async (tx) => {
      const existing = await tx.recurringRule.findFirst({
        where: { id, userId },
      });

      if (!existing) {
        throw new AppError("Recurring rule not found", 404, "NOT_FOUND");
      }

      await tx.recurringRule.delete({ where: { id } });

      await auditService.log({
        userId,
        entity: "RECURRING_RULE",
        entityId: id,
        action: "DELETE",
        beforeJson: existing,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        tx,
      });

      return { id, message: "Recurring rule deleted successfully" };
    });
  }

  /**
   * CRON PROCESSOR:
   * Finds all active recurring rules due on or before now,
   * generates atomic transactions, updates account balances,
   * advances nextDueDate, and deactivates expired rules.
   */
  async processDueRecurringRules() {
    const now = new Date();

    const dueRules = await prisma.recurringRule.findMany({
      where: {
        isActive: true,
        nextDueDate: { lte: now },
      },
      include: {
        account: true,
      },
    });

    let succeeded = 0;
    let failed = 0;
    const errors: { ruleId: string; error: string }[] = [];

    for (const rule of dueRules) {
      try {
        await prisma.$transaction(async (tx) => {
          // 1. Calculate balance update
          let balanceUpdate = rule.account.balance;
          if (rule.type === "INFLOW") {
            balanceUpdate = balanceUpdate.add(rule.amount);
          } else if (rule.type === "OUTFLOW") {
            balanceUpdate = balanceUpdate.sub(rule.amount);
          }

          // 2. Update account balance
          await tx.account.update({
            where: { id: rule.accountId },
            data: { balance: balanceUpdate },
          });

          // 3. Create the ledger transaction
          const transaction = await tx.transaction.create({
            data: {
              userId: rule.userId,
              accountId: rule.accountId,
              categoryId: rule.categoryId,
              type: rule.type,
              amount: rule.amount,
              fee: new Prisma.Decimal(0),
              date: rule.nextDueDate,
              description: `[Auto-Recurring] ${rule.description}`,
              payeeOrPayer: rule.payeeOrPayer,
              status: "POSTED",
              reference: `REC-${rule.id.substring(0, 8)}`,
              recurringRuleId: rule.id,
            },
          });

          // 4. Calculate next due date
          const nextDueDate = this.calculateNextDueDate(
            rule.nextDueDate,
            rule.frequency,
            rule.interval
          );

          // Check if expired
          const hasExpired = rule.endDate ? nextDueDate > rule.endDate : false;

          // 5. Update the recurring rule
          await tx.recurringRule.update({
            where: { id: rule.id },
            data: {
              nextDueDate,
              lastRunDate: now,
              isActive: !hasExpired,
            },
          });

          // 6. Audit log
          await auditService.log({
            userId: rule.userId,
            entity: "RECURRING_RULE",
            entityId: rule.id,
            action: "UPDATE",
            beforeJson: { ...rule },
            afterJson: { nextDueDate, lastRunDate: now, transactionId: transaction.id },
            tx,
          });
        });

        succeeded++;
      } catch (err: any) {
        failed++;
        errors.push({ ruleId: rule.id, error: err.message || "Unknown error" });
        console.error(`[RecurringService] Failed processing rule ${rule.id}:`, err);
      }
    }

    return {
      totalFound: dueRules.length,
      succeeded,
      failed,
      errors,
      processedAt: now,
    };
  }
}

export const recurringService = new RecurringService();
