import { z } from "zod";

export const createTransactionSchema = z
  .object({
    accountId: z.string().min(1, "Account ID is required"),
    destinationAccountId: z.string().optional().nullable(),
    categoryId: z.string().optional().nullable(),
    type: z.enum(["INFLOW", "OUTFLOW", "TRANSFER"]),
    amount: z.coerce.number().positive("Amount must be greater than 0"),
    fee: z.coerce.number().min(0, "Fee cannot be negative").default(0),
    date: z.coerce.date(),
    description: z.string().min(1, "Description is required").max(255),
    payeeOrPayer: z.string().max(255).optional().nullable(),
    reference: z.string().max(100).optional().nullable(),
    status: z.enum(["POSTED", "PENDING", "VOID"]).default("POSTED"),
    invoiceBillId: z.string().optional().nullable(),
  })
  .refine(
    (data) => {
      if (data.type === "TRANSFER") {
        return (
          !!data.destinationAccountId &&
          data.destinationAccountId !== data.accountId
        );
      }
      return true;
    },
    {
      message:
        "Transfer requires a distinct destination account different from source account",
      path: ["destinationAccountId"],
    }
  );

export const updateTransactionSchema = z
  .object({
    accountId: z.string().min(1).optional(),
    destinationAccountId: z.string().optional().nullable(),
    categoryId: z.string().optional().nullable(),
    type: z.enum(["INFLOW", "OUTFLOW", "TRANSFER"]).optional(),
    amount: z.coerce.number().positive().optional(),
    fee: z.coerce.number().min(0).optional(),
    date: z.coerce.date().optional(),
    description: z.string().min(1).max(255).optional(),
    payeeOrPayer: z.string().max(255).optional().nullable(),
    reference: z.string().max(100).optional().nullable(),
    status: z.enum(["POSTED", "PENDING", "VOID"]).optional(),
  })
  .refine(
    (data) => {
      if (data.type === "TRANSFER" && data.accountId && data.destinationAccountId) {
        return data.destinationAccountId !== data.accountId;
      }
      return true;
    },
    {
      message: "Destination account must differ from source account",
      path: ["destinationAccountId"],
    }
  );

export const transactionFilterSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  accountId: z.string().optional(),
  categoryId: z.string().optional(),
  type: z.enum(["INFLOW", "OUTFLOW", "TRANSFER"]).optional(),
  status: z.enum(["POSTED", "PENDING", "VOID"]).optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
  search: z.string().optional(),
});

export type CreateTransactionInput = z.infer<typeof createTransactionSchema>;
export type UpdateTransactionInput = z.infer<typeof updateTransactionSchema>;
export type TransactionFilterInput = z.infer<typeof transactionFilterSchema>;
