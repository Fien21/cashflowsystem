import { NextRequest } from "next/server";
import { requireAuth } from "@/server/auth";
import { accountService } from "@/server/services/account.service";
import { createAccountSchema } from "@/server/validators/account.validator";
import { apiSuccess, handleApiError } from "@/server/lib/api-handler";

export async function GET(_req: NextRequest) {
  try {
    const user = await requireAuth();
    const result = await accountService.getAccounts(user.id);
    return apiSuccess(result, 200);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();
    const body = await req.json();
    const data = createAccountSchema.parse(body);

    const ip = req.headers.get("x-forwarded-for") || "local";
    const userAgent = req.headers.get("user-agent") || undefined;

    const account = await accountService.createAccount(user.id, data, {
      ipAddress: ip,
      userAgent,
    });

    return apiSuccess(account, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
