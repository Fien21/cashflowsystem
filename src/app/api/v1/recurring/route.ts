import { NextRequest } from "next/server";
import { requireAuth } from "@/server/auth";
import { recurringService } from "@/server/services/recurring.service";
import { createRecurringRuleSchema } from "@/server/validators/recurring.validator";
import { apiSuccess, handleApiError } from "@/server/lib/api-handler";

export async function GET(_req: NextRequest) {
  try {
    const user = await requireAuth();
    const rules = await recurringService.getRecurringRules(user.id);
    return apiSuccess(rules, 200);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();
    const body = await req.json();
    const data = createRecurringRuleSchema.parse(body);

    const ip = req.headers.get("x-forwarded-for") || "local";
    const userAgent = req.headers.get("user-agent") || undefined;

    const created = await recurringService.createRecurringRule(user.id, data, {
      ipAddress: ip,
      userAgent,
    });

    return apiSuccess(created, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
