import { z } from "zod";

export const createInvoiceBillSchema = z.object({
  type: z.enum(["INVOICE", "BILL"]), // INVOICE = AR (Receivable), BILL = AP (Payable)
  counterparty: z.string().min(1, "Client or Vendor name is required").max(150),
  invoiceNumber: z.string().min(1, "Invoice or Bill number is required").max(100),
  amount: z.coerce.number().positive("Amount must be greater than 0"),
  issueDate: z.coerce.date(),
  dueDate: z.coerce.date(),
  accountId: z.string().optional().nullable(),
  categoryId: z.string().optional().nullable(),
  notes: z.string().max(500).optional().nullable(),
});

export const updateInvoiceBillSchema = z.object({
  counterparty: z.string().min(1).max(150).optional(),
  invoiceNumber: z.string().min(1).max(100).optional(),
  amount: z.coerce.number().positive().optional(),
  issueDate: z.coerce.date().optional(),
  dueDate: z.coerce.date().optional(),
  accountId: z.string().optional().nullable(),
  categoryId: z.string().optional().nullable(),
  status: z.enum(["DRAFT", "PENDING", "PAID", "OVERDUE", "CANCELLED"]).optional(),
  notes: z.string().max(500).optional().nullable(),
});

export const settleInvoiceBillSchema = z.object({
  accountId: z.string().min(1, "Settlement account is required"),
  paidDate: z.coerce.date().default(() => new Date()),
  fee: z.coerce.number().min(0).default(0),
  description: z.string().max(255).optional(),
});

export const invoiceBillQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  type: z.enum(["INVOICE", "BILL"]).optional(),
  status: z.enum(["DRAFT", "PENDING", "PAID", "OVERDUE", "CANCELLED"]).optional(),
  search: z.string().optional(),
});

export type CreateInvoiceBillInput = z.infer<typeof createInvoiceBillSchema>;
export type UpdateInvoiceBillInput = z.infer<typeof updateInvoiceBillSchema>;
export type SettleInvoiceBillInput = z.infer<typeof settleInvoiceBillSchema>;
export type InvoiceBillQueryInput = z.infer<typeof invoiceBillQuerySchema>;
