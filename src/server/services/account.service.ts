import prisma from "@/server/db/prisma";
import { Prisma } from "@prisma/client";
import { AppError } from "@/server/lib/api-handler";
import { auditService } from "./audit.service";
import { CreateAccountInput, UpdateAccountInput } from "@/server/validators/account.validator";

export class AccountService {
  async getAccounts(userId: string) {
    const accounts = await prisma.account.findMany({
      where: { userId },
      include: {
        _count: {
          select: {
            transactionsFrom: true,
            transactionsTo: true,
          },
        },
      },
      orderBy: [{ isActive: "desc" }, { createdAt: "asc" }],
    });

    // Compute total portfolio balances on server
    let totalLiquidity = new Prisma.Decimal(0);
    accounts.forEach((acc) => {
      if (acc.isActive) {
        if (acc.type === "CREDIT_CARD") {
          totalLiquidity = totalLiquidity.sub(acc.balance);
        } else {
          totalLiquidity = totalLiquidity.add(acc.balance);
        }
      }
    });

    return {
      accounts,
      summary: {
        totalAccounts: accounts.length,
        activeAccounts: accounts.filter((a) => a.isActive).length,
        totalLiquidity: Number(totalLiquidity.toFixed(2)),
      },
    };
  }

  async getAccountById(userId: string, id: string) {
    const account = await prisma.account.findFirst({
      where: { id, userId },
      include: {
        transactionsFrom: {
          orderBy: { date: "desc" },
          take: 10,
          include: { category: true },
        },
      },
    });

    if (!account) {
      throw new AppError("Account not found", 404, "NOT_FOUND");
    }

    return account;
  }

  async createAccount(
    userId: string,
    data: CreateAccountInput,
    meta?: { ipAddress?: string; userAgent?: string }
  ) {
    const initialBal = new Prisma.Decimal((data.initialBalance || 0).toFixed(2));

    const account = await prisma.account.create({
      data: {
        userId,
        name: data.name.trim(),
        type: data.type,
        currency: data.currency.toUpperCase(),
        initialBalance: initialBal,
        balance: initialBal,
        institution: data.institution?.trim() || null,
        accountNumber: data.accountNumber?.trim() || null,
      },
    });

    await auditService.log({
      userId,
      entity: "ACCOUNT",
      entityId: account.id,
      action: "CREATE",
      afterJson: account,
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
    });

    return account;
  }

  async updateAccount(
    userId: string,
    id: string,
    data: UpdateAccountInput,
    meta?: { ipAddress?: string; userAgent?: string }
  ) {
    const existing = await prisma.account.findFirst({
      where: { id, userId },
    });

    if (!existing) {
      throw new AppError("Account not found", 404, "NOT_FOUND");
    }

    const updated = await prisma.account.update({
      where: { id },
      data: {
        name: data.name !== undefined ? data.name.trim() : existing.name,
        type: data.type || existing.type,
        institution: data.institution !== undefined ? data.institution?.trim() || null : existing.institution,
        accountNumber: data.accountNumber !== undefined ? data.accountNumber?.trim() || null : existing.accountNumber,
        isActive: data.isActive !== undefined ? data.isActive : existing.isActive,
      },
    });

    await auditService.log({
      userId,
      entity: "ACCOUNT",
      entityId: id,
      action: "UPDATE",
      beforeJson: existing,
      afterJson: updated,
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
    });

    return updated;
  }

  async deleteAccount(
    userId: string,
    id: string,
    meta?: { ipAddress?: string; userAgent?: string }
  ) {
    const existing = await prisma.account.findFirst({
      where: { id, userId },
      include: {
        _count: {
          select: { transactionsFrom: true, transactionsTo: true },
        },
      },
    });

    if (!existing) {
      throw new AppError("Account not found", 404, "NOT_FOUND");
    }

    const totalTx = existing._count.transactionsFrom + existing._count.transactionsTo;

    if (totalTx > 0) {
      // If transactions exist, soft delete/deactivate to preserve ledger history
      const deactivated = await prisma.account.update({
        where: { id },
        data: { isActive: false },
      });

      await auditService.log({
        userId,
        entity: "ACCOUNT",
        entityId: id,
        action: "UPDATE",
        beforeJson: existing,
        afterJson: deactivated,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      });

      return {
        id,
        deactivated: true,
        message: "Account has linked ledger transactions; safely deactivated instead of deleted.",
      };
    }

    await prisma.account.delete({ where: { id } });

    await auditService.log({
      userId,
      entity: "ACCOUNT",
      entityId: id,
      action: "DELETE",
      beforeJson: existing,
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
    });

    return { id, deactivated: false, message: "Account deleted permanently." };
  }
}

export const accountService = new AccountService();
