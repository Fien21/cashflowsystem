import { NextRequest } from "next/server";
import { requireAuth } from "@/server/auth";
import { ledgerService } from "@/server/services/ledger.service";
import { updateTransactionSchema } from "@/server/validators/transaction.validator";
import { apiSuccess, handleApiError } from "@/server/lib/api-handler";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(req: NextRequest, { params }: RouteParams) {
  try {
    const user = await requireAuth();
    const { id } = await params;
    const transaction = await ledgerService.getTransactionById(user.id, id);
    return apiSuccess(transaction);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: NextRequest, { params }: RouteParams) {
  try {
    const user = await requireAuth();
    const { id } = await params;
    const body = await req.json();

    const data = updateTransactionSchema.parse(body);
    const ip = req.headers.get("x-forwarded-for") || "local";
    const userAgent = req.headers.get("user-agent");

    const updated = await ledgerService.updateTransaction(
      user.id,
      id,
      data,
      ip,
      userAgent
    );

    return apiSuccess(updated);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(req: NextRequest, { params }: RouteParams) {
  try {
    const user = await requireAuth();
    const { id } = await params;
    const ip = req.headers.get("x-forwarded-for") || "local";
    const userAgent = req.headers.get("user-agent");

    const result = await ledgerService.deleteTransaction(
      user.id,
      id,
      ip,
      userAgent
    );

    return apiSuccess(result);
  } catch (error) {
    return handleApiError(error);
  }
}
