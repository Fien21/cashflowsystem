import { z } from "zod";

export const createAccountSchema = z.object({
  name: z.string().min(1, "Account name is required").max(100),
  type: z.enum(["BANK", "CASH", "EWALLET", "CREDIT_CARD"]).default("BANK"),
  currency: z.string().min(3).max(3).default("PHP"),
  initialBalance: z.coerce.number().default(0),
  institution: z.string().max(100).optional().nullable(),
  accountNumber: z.string().max(50).optional().nullable(),
});

export const updateAccountSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  type: z.enum(["BANK", "CASH", "EWALLET", "CREDIT_CARD"]).optional(),
  institution: z.string().max(100).optional().nullable(),
  accountNumber: z.string().max(50).optional().nullable(),
  isActive: z.boolean().optional(),
});

export type CreateAccountInput = z.infer<typeof createAccountSchema>;
export type UpdateAccountInput = z.infer<typeof updateAccountSchema>;
