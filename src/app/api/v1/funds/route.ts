import { NextRequest } from "next/server";
import { requireAuth } from "@/server/auth";
import { fundService } from "@/server/services/fund.service";
import { apiSuccess, handleApiError } from "@/server/lib/api-handler";

// GET /api/v1/funds - totals per fund + overall total
export async function GET(_req: NextRequest) {
  try {
    const user = await requireAuth();
    const summary = await fundService.getSummary(user.id);
    return apiSuccess(summary);
  } catch (error) {
    return handleApiError(error);
  }
}
