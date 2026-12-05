import { z } from "zod";

export const createFundEntrySchema = z.object({
  amount: z.coerce.number().positive("Amount must be greater than 0"),
  date: z.coerce.date(),
  description: z.string().max(255).optional().nullable(),
  payeeOrPayer: z.string().max(255).optional().nullable(),
});

export type CreateFundEntryInput = z.infer<typeof createFundEntrySchema>;
