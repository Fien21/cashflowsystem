import { NextRequest } from "next/server";
import { requireAuth } from "@/server/auth";
import { invoiceBillService } from "@/server/services/invoice-bill.service";
import {
  createInvoiceBillSchema,
  invoiceBillQuerySchema,
} from "@/server/validators/invoice-bill.validator";
import { apiSuccess, handleApiError } from "@/server/lib/api-handler";

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth();
    const url = new URL(req.url);

    const filter = invoiceBillQuerySchema.parse({
      page: url.searchParams.get("page") ?? undefined,
      limit: url.searchParams.get("limit") ?? undefined,
      type: url.searchParams.get("type") ?? undefined,
      status: url.searchParams.get("status") ?? undefined,
      search: url.searchParams.get("search") ?? undefined,
    });

    const result = await invoiceBillService.getInvoicesBills(user.id, filter);
    return apiSuccess(result, 200);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();
    const body = await req.json();
    const data = createInvoiceBillSchema.parse(body);

    const ip = req.headers.get("x-forwarded-for") || "local";
    const userAgent = req.headers.get("user-agent") || undefined;

    const item = await invoiceBillService.createInvoiceBill(user.id, data, {
      ipAddress: ip,
      userAgent,
    });

    return apiSuccess(item, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
