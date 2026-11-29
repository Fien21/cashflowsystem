import prisma from "@/server/db/prisma";
import { Prisma, InvoiceBillStatus, TransactionType } from "@prisma/client";
import { AppError } from "@/server/lib/api-handler";
import { auditService } from "./audit.service";
import {
  CreateInvoiceBillInput,
  UpdateInvoiceBillInput,
  SettleInvoiceBillInput,
  InvoiceBillQueryInput,
} from "@/server/validators/invoice-bill.validator";

export class InvoiceBillService {
  async getInvoicesBills(userId: string, query: InvoiceBillQueryInput) {
    const page = Math.max(1, query.page || 1);
    const limit = Math.min(100, Math.max(1, query.limit || 20));
    const skip = (page - 1) * limit;

    // Auto-mark overdue bills/invoices that are past due
    const now = new Date();
    await prisma.invoiceOrBill.updateMany({
      where: {
        userId,
        status: "PENDING",
        dueDate: { lt: now },
      },
      data: { status: "OVERDUE" },
    });

    const where: Prisma.InvoiceOrBillWhereInput = {
      userId,
      ...(query.type ? { type: query.type } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.search
        ? {
            OR: [
              { counterparty: { contains: query.search, mode: "insensitive" } },
              { invoiceNumber: { contains: query.search, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const [items, total, summaryAggregation] = await Promise.all([
      prisma.invoiceOrBill.findMany({
        where,
        include: {
          account: { select: { id: true, name: true } },
          category: { select: { id: true, name: true, color: true } },
        },
        orderBy: [{ dueDate: "asc" }, { createdAt: "desc" }],
        skip,
        take: limit,
      }),
      prisma.invoiceOrBill.count({ where }),
      prisma.invoiceOrBill.findMany({
        where: {
          userId,
          status: { in: ["PENDING", "OVERDUE"] },
        },
        select: {
          type: true,
          amount: true,
          status: true,
        },
      }),
    ]);

    // Compute portfolio summary metrics on the server
    let totalReceivables = 0;
    let totalPayables = 0;
    let overdueCount = 0;

    summaryAggregation.forEach((item) => {
      const val = Number(item.amount);
      if (item.type === "INVOICE") {
        totalReceivables += val;
      } else {
        totalPayables += val;
      }
      if (item.status === "OVERDUE") {
        overdueCount++;
      }
    });

    return {
      items: items.map((i) => ({
        ...i,
        amount: Number(i.amount),
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      summary: {
        totalReceivables: Number(totalReceivables.toFixed(2)),
        totalPayables: Number(totalPayables.toFixed(2)),
        netPending: Number((totalReceivables - totalPayables).toFixed(2)),
        overdueCount,
      },
    };
  }

  async getInvoiceBillById(userId: string, id: string) {
    const item = await prisma.invoiceOrBill.findFirst({
      where: { id, userId },
      include: {
        account: true,
        category: true,
        transactions: true,
      },
    });

    if (!item) {
      throw new AppError("Invoice or Bill not found", 404, "NOT_FOUND");
    }

    return {
      ...item,
      amount: Number(item.amount),
    };
  }

  async createInvoiceBill(
    userId: string,
    input: CreateInvoiceBillInput,
    meta?: { ipAddress?: string; userAgent?: string }
  ) {
    const now = new Date();
    const initialStatus: InvoiceBillStatus = input.dueDate < now ? "OVERDUE" : "PENDING";
    const amountDec = new Prisma.Decimal(input.amount.toFixed(2));

    return await prisma.$transaction(async (tx) => {
      const created = await tx.invoiceOrBill.create({
        data: {
          userId,
          type: input.type,
          counterparty: input.counterparty.trim(),
          invoiceNumber: input.invoiceNumber.trim(),
          amount: amountDec,
          issueDate: input.issueDate,
          dueDate: input.dueDate,
          accountId: input.accountId || null,
          categoryId: input.categoryId || null,
          status: initialStatus,
          notes: input.notes?.trim() || null,
        },
        include: { account: true, category: true },
      });

      await auditService.log({
        userId,
        entity: "INVOICE_BILL",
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

  async updateInvoiceBill(
    userId: string,
    id: string,
    input: UpdateInvoiceBillInput,
    meta?: { ipAddress?: string; userAgent?: string }
  ) {
    return await prisma.$transaction(async (tx) => {
      const existing = await tx.invoiceOrBill.findFirst({
        where: { id, userId },
      });

      if (!existing) {
        throw new AppError("Invoice or Bill not found", 404, "NOT_FOUND");
      }

      if (existing.status === "PAID" && input.amount && !existing.amount.equals(new Prisma.Decimal(input.amount))) {
        throw new AppError(
          "Cannot alter amount of an already settled invoice/bill. Reverse the payment first.",
          400,
          "ALREADY_SETTLED"
        );
      }

      const updated = await tx.invoiceOrBill.update({
        where: { id },
        data: {
          counterparty: input.counterparty?.trim() || existing.counterparty,
          invoiceNumber: input.invoiceNumber?.trim() || existing.invoiceNumber,
          amount: input.amount ? new Prisma.Decimal(input.amount.toFixed(2)) : existing.amount,
          issueDate: input.issueDate || existing.issueDate,
          dueDate: input.dueDate || existing.dueDate,
          accountId: input.accountId !== undefined ? input.accountId : existing.accountId,
          categoryId: input.categoryId !== undefined ? input.categoryId : existing.categoryId,
          status: input.status || existing.status,
          notes: input.notes !== undefined ? input.notes?.trim() : existing.notes,
        },
        include: { account: true, category: true },
      });

      await auditService.log({
        userId,
        entity: "INVOICE_BILL",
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

  async deleteInvoiceBill(
    userId: string,
    id: string,
    meta?: { ipAddress?: string; userAgent?: string }
  ) {
    return await prisma.$transaction(async (tx) => {
      const existing = await tx.invoiceOrBill.findFirst({
        where: { id, userId },
      });

      if (!existing) {
        throw new AppError("Invoice or Bill not found", 404, "NOT_FOUND");
      }

      if (existing.status === "PAID") {
        throw new AppError(
          "Cannot delete a settled invoice or bill. Linked ledger transaction must be voided or deleted first.",
          400,
          "CANNOT_DELETE_PAID"
        );
      }

      await tx.invoiceOrBill.delete({ where: { id } });

      await auditService.log({
        userId,
        entity: "INVOICE_BILL",
        entityId: id,
        action: "DELETE",
        beforeJson: existing,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        tx,
      });

      return { id, message: "Invoice or Bill deleted successfully" };
    });
  }

  /**
   * ATOMIC SETTLEMENT:
   * Marks Invoice/Bill as PAID, creates ledger Transaction,
   * updates Account balance, and logs audit record in one transaction.
   */
  async settleInvoiceBill(
    userId: string,
    id: string,
    input: SettleInvoiceBillInput,
    meta?: { ipAddress?: string; userAgent?: string }
  ) {
    return await prisma.$transaction(async (tx) => {
      const invoice = await tx.invoiceOrBill.findFirst({
        where: { id, userId },
      });

      if (!invoice) {
        throw new AppError("Invoice or Bill not found", 404, "NOT_FOUND");
      }

      if (invoice.status === "PAID") {
        throw new AppError("Invoice or Bill has already been settled", 400, "ALREADY_PAID");
      }

      const account = await tx.account.findFirst({
        where: { id: input.accountId, userId, isActive: true },
      });

      if (!account) {
        throw new AppError("Settlement account not found or inactive", 404, "ACCOUNT_NOT_FOUND");
      }

      const isInvoice = invoice.type === "INVOICE";
      const txType: TransactionType = isInvoice ? "INFLOW" : "OUTFLOW";
      const feeDec = new Prisma.Decimal((input.fee || 0).toFixed(2));
      const amountDec = invoice.amount;

      // Calculate balance update
      let newBalance = account.balance;
      if (isInvoice) {
        // Receivable collected -> Inflow (+ amount - fee)
        const net = amountDec.minus(feeDec);
        newBalance = newBalance.add(net);
      } else {
        // Payable paid -> Outflow (- amount - fee)
        const net = amountDec.plus(feeDec);
        newBalance = newBalance.sub(net);
      }

      // Update account balance
      await tx.account.update({
        where: { id: account.id },
        data: { balance: newBalance },
      });

      // Default description
      const description =
        input.description ||
        (isInvoice
          ? `Settlement for Invoice #${invoice.invoiceNumber} from ${invoice.counterparty}`
          : `Payment for Bill #${invoice.invoiceNumber} to ${invoice.counterparty}`);

      // Create ledger transaction
      const transaction = await tx.transaction.create({
        data: {
          userId,
          accountId: account.id,
          categoryId: invoice.categoryId || null,
          type: txType,
          amount: amountDec,
          fee: feeDec,
          date: input.paidDate,
          description,
          payeeOrPayer: invoice.counterparty,
          status: "POSTED",
          reference: invoice.invoiceNumber,
          invoiceBillId: invoice.id,
        },
      });

      // Mark Invoice/Bill as PAID
      const updatedInvoice = await tx.invoiceOrBill.update({
        where: { id: invoice.id },
        data: {
          status: "PAID",
          paidDate: input.paidDate,
          accountId: account.id,
        },
        include: { account: true, category: true },
      });

      // Audit Log
      await auditService.log({
        userId,
        entity: "INVOICE_BILL",
        entityId: invoice.id,
        action: "SETTLE",
        beforeJson: invoice,
        afterJson: { ...updatedInvoice, linkedTransactionId: transaction.id },
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        tx,
      });

      return {
        invoice: {
          ...updatedInvoice,
          amount: Number(updatedInvoice.amount),
        },
        transaction: {
          ...transaction,
          amount: Number(transaction.amount),
          fee: Number(transaction.fee),
        },
      };
    });
  }
}

export const invoiceBillService = new InvoiceBillService();
