import { NextRequest } from "next/server";
import { requireAuth } from "@/server/auth";
import { invoiceBillService } from "@/server/services/invoice-bill.service";
import { updateInvoiceBillSchema } from "@/server/validators/invoice-bill.validator";
import { apiSuccess, handleApiError } from "@/server/lib/api-handler";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await params;
    const item = await invoiceBillService.getInvoiceBillById(user.id, id);
    return apiSuccess(item, 200);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await params;
    const body = await req.json();
    const data = updateInvoiceBillSchema.parse(body);

    const ip = req.headers.get("x-forwarded-for") || "local";
    const userAgent = req.headers.get("user-agent") || undefined;

    const updated = await invoiceBillService.updateInvoiceBill(user.id, id, data, {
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

    const result = await invoiceBillService.deleteInvoiceBill(user.id, id, {
      ipAddress: ip,
      userAgent,
    });

    return apiSuccess(result, 200);
  } catch (error) {
    return handleApiError(error);
  }
}
