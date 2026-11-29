import { NextRequest } from "next/server";
import { requireAuth } from "@/server/auth";
import { budgetService } from "@/server/services/budget.service";
import {
  createBudgetSchema,
  budgetQuerySchema,
} from "@/server/validators/budget.validator";
import { apiSuccess, handleApiError } from "@/server/lib/api-handler";

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth();
    const url = new URL(req.url);

    const filter = budgetQuerySchema.parse({
      period: url.searchParams.get("period") ?? undefined,
      year: url.searchParams.get("year") ?? undefined,
      month: url.searchParams.get("month") ?? undefined,
    });

    const result = await budgetService.getBudgetsWithActuals(user.id, filter);
    return apiSuccess(result, 200);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();
    const body = await req.json();
    const data = createBudgetSchema.parse(body);

    const ip = req.headers.get("x-forwarded-for") || "local";
    const userAgent = req.headers.get("user-agent") || undefined;

    const budget = await budgetService.createBudget(user.id, data, {
      ipAddress: ip,
      userAgent,
    });

    return apiSuccess(budget, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
