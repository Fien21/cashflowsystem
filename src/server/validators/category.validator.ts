import { z } from "zod";

export const createCategorySchema = z.object({
  name: z.string().min(1, "Category name is required").max(100),
  type: z.enum(["INCOME", "EXPENSE"]).default("EXPENSE"),
  color: z.string().max(30).optional().default("#64748b"),
  icon: z.string().max(50).optional().default("tag"),
});

export const updateCategorySchema = z.object({
  name: z.string().min(1).max(100).optional(),
  type: z.enum(["INCOME", "EXPENSE"]).optional(),
  color: z.string().max(30).optional(),
  icon: z.string().max(50).optional(),
});

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
