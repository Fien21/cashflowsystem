import { NextRequest } from "next/server";
import { requireAuth } from "@/server/auth";
import { budgetService } from "@/server/services/budget.service";
import { updateBudgetSchema } from "@/server/validators/budget.validator";
import { apiSuccess, handleApiError } from "@/server/lib/api-handler";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await params;
    const body = await req.json();
    const data = updateBudgetSchema.parse(body);

    const ip = req.headers.get("x-forwarded-for") || "local";
    const userAgent = req.headers.get("user-agent") || undefined;

    const updated = await budgetService.updateBudget(user.id, id, data, {
      ipAddress: ip,
      userAgent,
    });

    return apiSuccess(updated, 200);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await params;
    const ip = req.headers.get("x-forwarded-for") || "local";
    const userAgent = req.headers.get("user-agent") || undefined;

    const result = await budgetService.deleteBudget(user.id, id, {
      ipAddress: ip,
      userAgent,
    });

    return apiSuccess(result, 200);
  } catch (error) {
    return handleApiError(error);
  }
}
