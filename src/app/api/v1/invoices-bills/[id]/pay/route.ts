import { NextRequest } from "next/server";
import { requireAuth } from "@/server/auth";
import { invoiceBillService } from "@/server/services/invoice-bill.service";
import { settleInvoiceBillSchema } from "@/server/validators/invoice-bill.validator";
import { apiSuccess, handleApiError } from "@/server/lib/api-handler";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await params;
    const body = await req.json();
    const data = settleInvoiceBillSchema.parse(body);

    const ip = req.headers.get("x-forwarded-for") || "local";
    const userAgent = req.headers.get("user-agent") || undefined;

    const result = await invoiceBillService.settleInvoiceBill(user.id, id, data, {
      ipAddress: ip,
      userAgent,
    });

    return apiSuccess(result, 200);
  } catch (error) {
    return handleApiError(error);
  }
}
