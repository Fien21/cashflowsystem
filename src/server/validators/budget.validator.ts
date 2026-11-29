import { z } from "zod";

export const createBudgetSchema = z.object({
  categoryId: z.string().min(1, "Category ID is required"),
  amount: z.coerce.number().positive("Budget amount must be greater than 0"),
  period: z.enum(["MONTHLY", "QUARTERLY", "ANNUALLY"]).default("MONTHLY"),
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
});

export const updateBudgetSchema = z.object({
  amount: z.coerce.number().positive().optional(),
  period: z.enum(["MONTHLY", "QUARTERLY", "ANNUALLY"]).optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
});

export const budgetQuerySchema = z.object({
  year: z.coerce.number().int().optional(),
  month: z.coerce.number().int().min(1).max(12).optional(),
  period: z.enum(["MONTHLY", "QUARTERLY", "ANNUALLY"]).optional(),
});

export type CreateBudgetInput = z.infer<typeof createBudgetSchema>;
export type UpdateBudgetInput = z.infer<typeof updateBudgetSchema>;
export type BudgetQueryInput = z.infer<typeof budgetQuerySchema>;
