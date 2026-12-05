import { NextRequest } from "next/server";
import { requireAuth } from "@/server/auth";
import { ledgerService } from "@/server/services/ledger.service";
import {
  createTransactionSchema,
  transactionFilterSchema,
} from "@/server/validators/transaction.validator";
import { apiSuccess, handleApiError } from "@/server/lib/api-handler";

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth();
    const url = new URL(req.url);

    const queryParams = {
      page: url.searchParams.get("page") ?? undefined,
      limit: url.searchParams.get("limit") ?? undefined,
      accountId: url.searchParams.get("accountId") ?? undefined,
      categoryId: url.searchParams.get("categoryId") ?? undefined,
      type: url.searchParams.get("type") ?? undefined,
      status: url.searchParams.get("status") ?? undefined,
      startDate: url.searchParams.get("startDate") ?? undefined,
      endDate: url.searchParams.get("endDate") ?? undefined,
      search: url.searchParams.get("search") ?? undefined,
    };

    const filters = transactionFilterSchema.parse(queryParams);
    const result = await ledgerService.getTransactions(user.id, filters);

    return apiSuccess(result, 200);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();
    const body = await req.json();

    const data = createTransactionSchema.parse(body);
    const ip = req.headers.get("x-forwarded-for") || "local";
    const userAgent = req.headers.get("user-agent");

    const transaction = await ledgerService.createTransaction(
      user.id,
      data,
      ip,
      userAgent
    );

    return apiSuccess(transaction, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
