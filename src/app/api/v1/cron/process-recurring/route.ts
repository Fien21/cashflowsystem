import { NextRequest } from "next/server";
import { requireCronSecret } from "@/server/auth";
import { recurringService } from "@/server/services/recurring.service";
import { apiSuccess, handleApiError } from "@/server/lib/api-handler";

export async function POST(req: NextRequest) {
  try {
    // Enforce internal cron secret verification
    requireCronSecret(req);

    const result = await recurringService.processDueRecurringRules();
    return apiSuccess(result, 200);
  } catch (error) {
    return handleApiError(error);
  }
}
