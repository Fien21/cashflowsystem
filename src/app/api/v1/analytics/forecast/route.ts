import { NextRequest } from "next/server";
import { requireAuth } from "@/server/auth";
import { forecastService } from "@/server/services/forecast.service";
import { apiSuccess, handleApiError } from "@/server/lib/api-handler";

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth();
    const url = new URL(req.url);
    const daysParam = url.searchParams.get("days");
    const days = daysParam ? parseInt(daysParam, 10) : 30;

    const forecast = await forecastService.getForecast(user.id, isNaN(days) ? 30 : days);
    return apiSuccess(forecast, 200);
  } catch (error) {
    return handleApiError(error);
  }
}
