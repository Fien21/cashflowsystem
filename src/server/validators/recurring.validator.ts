import { z } from "zod";

export const createRecurringRuleSchema = z.object({
  accountId: z.string().min(1, "Account ID is required"),
  categoryId: z.string().optional().nullable(),
  type: z.enum(["INFLOW", "OUTFLOW", "TRANSFER"]),
  amount: z.coerce.number().positive("Amount must be greater than 0"),
  frequency: z.enum(["DAILY", "WEEKLY", "BIWEEKLY", "MONTHLY", "QUARTERLY", "ANNUALLY"]).default("MONTHLY"),
  interval: z.coerce.number().int().min(1).default(1),
  startDate: z.coerce.date(),
  endDate: z.coerce.date().optional().nullable(),
  description: z.string().min(1, "Description is required").max(255),
  payeeOrPayer: z.string().max(150).optional().nullable(),
});

export const updateRecurringRuleSchema = z.object({
  accountId: z.string().min(1).optional(),
  categoryId: z.string().optional().nullable(),
  type: z.enum(["INFLOW", "OUTFLOW", "TRANSFER"]).optional(),
  amount: z.coerce.number().positive().optional(),
  frequency: z.enum(["DAILY", "WEEKLY", "BIWEEKLY", "MONTHLY", "QUARTERLY", "ANNUALLY"]).optional(),
  interval: z.coerce.number().int().min(1).optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional().nullable(),
  nextDueDate: z.coerce.date().optional(),
  description: z.string().min(1).max(255).optional(),
  payeeOrPayer: z.string().max(150).optional().nullable(),
  isActive: z.boolean().optional(),
});

export type CreateRecurringRuleInput = z.infer<typeof createRecurringRuleSchema>;
export type UpdateRecurringRuleInput = z.infer<typeof updateRecurringRuleSchema>;
