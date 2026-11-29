import { NextRequest } from "next/server";
import { requireAuth } from "@/server/auth";
import { forecastService } from "@/server/services/forecast.service";
import { apiSuccess, handleApiError } from "@/server/lib/api-handler";

export async function GET(_req: NextRequest) {
  try {
    const user = await requireAuth();
    const summary = await forecastService.getSummaryMetrics(user.id);
    return apiSuccess(summary, 200);
  } catch (error) {
    return handleApiError(error);
  }
}
