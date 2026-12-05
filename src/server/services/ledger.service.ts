import prisma from "@/server/db/prisma";
import { AppError } from "@/server/lib/api-handler";
import { auditService } from "@/server/services/audit.service";
import {
  CreateTransactionInput,
  UpdateTransactionInput,
  TransactionFilterInput,
} from "@/server/validators/transaction.validator";
import { Prisma, TransactionType, TransactionStatus } from "@prisma/client";

export class LedgerService {
  /**
   * Helper to verify account ownership
   */
  private async getOwnedAccount(
    tx: Prisma.TransactionClient,
    accountId: string,
    userId: string
  ) {
    const account = await tx.account.findFirst({
      where: { id: accountId, userId },
    });
    if (!account) {
      throw new AppError(
        `Account not found or access denied: ${accountId}`,
        404,
        "ACCOUNT_NOT_FOUND"
      );
    }
    return account;
  }

  /**
   * Helper to apply transaction balance effect to account(s)
   */
  private async applyBalanceEffect(
    tx: Prisma.TransactionClient,
    params: {
      type: TransactionType;
      amount: Prisma.Decimal;
      fee: Prisma.Decimal;
      accountId: string;
      destinationAccountId?: string | null;
      factor: number; // +1 to apply, -1 to revert
    }
  ) {
    const { type, amount, fee, accountId, destinationAccountId, factor } = params;

    if (type === "INFLOW") {
      // Net inflow = amount - fee
      const netInflow = amount.minus(fee).mul(factor);
      await tx.account.update({
        where: { id: accountId },
        data: { balance: { increment: netInflow } },
      });
    } else if (type === "OUTFLOW") {
      // Net outflow = amount + fee
      const netOutflow = amount.plus(fee).mul(factor);
      await tx.account.update({
        where: { id: accountId },
        data: { balance: { decrement: netOutflow } },
      });
    } else if (type === "TRANSFER") {
      if (!destinationAccountId) {
        throw new AppError(
          "Destination account is required for transfers",
          400,
          "DESTINATION_ACCOUNT_REQUIRED"
        );
      }
      // Deduct (amount + fee) from source
      const netSourceDeduction = amount.plus(fee).mul(factor);
      await tx.account.update({
        where: { id: accountId },
        data: { balance: { decrement: netSourceDeduction } },
      });

      // Add amount to destination
      const destAddition = amount.mul(factor);
      await tx.account.update({
        where: { id: destinationAccountId },
        data: { balance: { increment: destAddition } },
      });
    }
  }

  /**
   * Create a new transaction atomically with double-entry balance adjustment
   */
  async createTransaction(
    userId: string,
    data: CreateTransactionInput,
    ipAddress?: string | null,
    userAgent?: string | null
  ) {
    return await prisma.$transaction(async (tx) => {
      // 1. Verify source account ownership
      await this.getOwnedAccount(tx, data.accountId, userId);

      // 2. If transfer, verify destination account ownership
      if (data.type === "TRANSFER") {
        if (!data.destinationAccountId) {
          throw new AppError(
            "Destination account required for transfer",
            400,
            "DESTINATION_ACCOUNT_REQUIRED"
          );
        }
        await this.getOwnedAccount(tx, data.destinationAccountId, userId);
      }

      // 3. Verify category ownership if provided
      if (data.categoryId) {
        const category = await tx.category.findFirst({
          where: {
            id: data.categoryId,
            OR: [{ userId }, { userId: null }],
          },
        });
        if (!category) {
          throw new AppError("Category not found", 404, "CATEGORY_NOT_FOUND");
        }
      }

      const amountDec = new Prisma.Decimal(data.amount);
      const feeDec = new Prisma.Decimal(data.fee || 0);

      // 4. Create transaction record
      const transaction = await tx.transaction.create({
        data: {
          userId,
          accountId: data.accountId,
          destinationAccountId:
            data.type === "TRANSFER" ? data.destinationAccountId : null,
          categoryId: data.categoryId ?? null,
          type: data.type,
          amount: amountDec,
          fee: feeDec,
          date: data.date,
          description: data.description.trim(),
          payeeOrPayer: data.payeeOrPayer?.trim() ?? null,
          reference: data.reference?.trim() ?? null,
          status: data.status ?? "POSTED",
          invoiceBillId: data.invoiceBillId ?? null,
        },
        include: {
          account: { select: { id: true, name: true, type: true } },
          destinationAccount: { select: { id: true, name: true, type: true } },
          category: { select: { id: true, name: true, color: true, icon: true } },
        },
      });

      // 5. Update balances if transaction is POSTED
      if (transaction.status === "POSTED") {
        await this.applyBalanceEffect(tx, {
          type: transaction.type,
          amount: amountDec,
          fee: feeDec,
          accountId: data.accountId,
          destinationAccountId: data.destinationAccountId,
          factor: 1,
        });
      }

      // 6. Record audit log
      await auditService.log({
        userId,
        entity: "TRANSACTION",
        entityId: transaction.id,
        action: "CREATE",
        afterJson: transaction,
        ipAddress,
        userAgent,
        tx,
      });

      return transaction;
    });
  }

  /**
   * Update an existing transaction atomically
   */
  async updateTransaction(
    userId: string,
    id: string,
    data: UpdateTransactionInput,
    ipAddress?: string | null,
    userAgent?: string | null
  ) {
    return await prisma.$transaction(async (tx) => {
      // 1. Fetch current transaction with row-level ownership check
      const current = await tx.transaction.findFirst({
        where: { id, userId },
      });

      if (!current) {
        throw new AppError("Transaction not found", 404, "TRANSACTION_NOT_FOUND");
      }

      // 2. Revert previous balance impact if it was POSTED
      if (current.status === "POSTED") {
        await this.applyBalanceEffect(tx, {
          type: current.type,
          amount: current.amount,
          fee: current.fee,
          accountId: current.accountId,
          destinationAccountId: current.destinationAccountId,
          factor: -1, // Revert
        });
      }

      // 3. Determine new values
      const newAccountId = data.accountId ?? current.accountId;
      const newType = data.type ?? current.type;
      const newDestAccountId =
        newType === "TRANSFER"
          ? data.destinationAccountId !== undefined
            ? data.destinationAccountId
            : current.destinationAccountId
          : null;

      // Verify accounts ownership
      await this.getOwnedAccount(tx, newAccountId, userId);
      if (newType === "TRANSFER" && newDestAccountId) {
        await this.getOwnedAccount(tx, newDestAccountId, userId);
      }

      if (data.categoryId) {
        const category = await tx.category.findFirst({
          where: {
            id: data.categoryId,
            OR: [{ userId }, { userId: null }],
          },
        });
        if (!category) {
          throw new AppError("Category not found", 404, "CATEGORY_NOT_FOUND");
        }
      }

      const newAmount =
        data.amount !== undefined ? new Prisma.Decimal(data.amount) : current.amount;
      const newFee =
        data.fee !== undefined ? new Prisma.Decimal(data.fee) : current.fee;
      const newStatus = data.status ?? current.status;

      // 4. Update the transaction
      const updated = await tx.transaction.update({
        where: { id },
        data: {
          accountId: newAccountId,
          destinationAccountId: newDestAccountId,
          categoryId:
            data.categoryId !== undefined ? data.categoryId : current.categoryId,
          type: newType,
          amount: newAmount,
          fee: newFee,
          date: data.date ?? current.date,
          description:
            data.description !== undefined
              ? data.description.trim()
              : current.description,
          payeeOrPayer:
            data.payeeOrPayer !== undefined
              ? data.payeeOrPayer?.trim() ?? null
              : current.payeeOrPayer,
          reference:
            data.reference !== undefined
              ? data.reference?.trim() ?? null
              : current.reference,
          status: newStatus,
        },
        include: {
          account: { select: { id: true, name: true, type: true } },
          destinationAccount: { select: { id: true, name: true, type: true } },
          category: { select: { id: true, name: true, color: true, icon: true } },
        },
      });

      // 5. Apply new balance impact if new status is POSTED
      if (newStatus === "POSTED") {
        await this.applyBalanceEffect(tx, {
          type: newType,
          amount: newAmount,
          fee: newFee,
          accountId: newAccountId,
          destinationAccountId: newDestAccountId,
          factor: 1, // Apply
        });
      }

      // 6. Record audit log
      await auditService.log({
        userId,
        entity: "TRANSACTION",
        entityId: id,
        action: "UPDATE",
        beforeJson: current,
        afterJson: updated,
        ipAddress,
        userAgent,
        tx,
      });

      return updated;
    });
  }

  /**
   * Delete a transaction atomically and restore account balance
   */
  async deleteTransaction(
    userId: string,
    id: string,
    ipAddress?: string | null,
    userAgent?: string | null
  ) {
    return await prisma.$transaction(async (tx) => {
      const current = await tx.transaction.findFirst({
        where: { id, userId },
      });

      if (!current) {
        throw new AppError("Transaction not found", 404, "TRANSACTION_NOT_FOUND");
      }

      // Revert balance if POSTED
      if (current.status === "POSTED") {
        await this.applyBalanceEffect(tx, {
          type: current.type,
          amount: current.amount,
          fee: current.fee,
          accountId: current.accountId,
          destinationAccountId: current.destinationAccountId,
          factor: -1,
        });
      }

      await tx.transaction.delete({
        where: { id },
      });

      await auditService.log({
        userId,
        entity: "TRANSACTION",
        entityId: id,
        action: "DELETE",
        beforeJson: current,
        ipAddress,
        userAgent,
        tx,
      });

      return { id, message: "Transaction deleted successfully" };
    });
  }

  /**
   * Get single transaction by ID with row-level ownership check
   */
  async getTransactionById(userId: string, id: string) {
    const transaction = await prisma.transaction.findFirst({
      where: { id, userId },
      include: {
        account: { select: { id: true, name: true, type: true, currency: true } },
        destinationAccount: {
          select: { id: true, name: true, type: true, currency: true },
        },
        category: { select: { id: true, name: true, color: true, icon: true } },
        invoiceBill: {
          select: { id: true, invoiceNumber: true, counterparty: true, type: true },
        },
      },
    });

    if (!transaction) {
      throw new AppError("Transaction not found", 404, "NOT_FOUND");
    }

    return transaction;
  }

  /**
   * List paginated transactions with server-side filters
   */
  async getTransactions(userId: string, filters: TransactionFilterInput) {
    const page = Math.max(1, filters.page);
    const limit = Math.min(100, Math.max(1, filters.limit));
    const skip = (page - 1) * limit;

    const where: Prisma.TransactionWhereInput = {
      userId,
      ...(filters.accountId
        ? {
            OR: [
              { accountId: filters.accountId },
              { destinationAccountId: filters.accountId },
            ],
          }
        : {}),
      ...(filters.categoryId ? { categoryId: filters.categoryId } : {}),
      ...(filters.type ? { type: filters.type } : {}),
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.startDate || filters.endDate
        ? {
            date: {
              ...(filters.startDate ? { gte: filters.startDate } : {}),
              ...(filters.endDate ? { lte: filters.endDate } : {}),
            },
          }
        : {}),
      ...(filters.search
        ? {
            OR: [
              { description: { contains: filters.search, mode: "insensitive" } },
              { payeeOrPayer: { contains: filters.search, mode: "insensitive" } },
              { reference: { contains: filters.search, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const [transactions, total] = await Promise.all([
      prisma.transaction.findMany({
        where,
        orderBy: { date: "desc" },
        skip,
        take: limit,
        include: {
          account: { select: { id: true, name: true, type: true, currency: true } },
          destinationAccount: {
            select: { id: true, name: true, type: true, currency: true },
          },
          category: { select: { id: true, name: true, color: true, icon: true } },
        },
      }),
      prisma.transaction.count({ where }),
    ]);

    return {
      transactions,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}

export const ledgerService = new LedgerService();
