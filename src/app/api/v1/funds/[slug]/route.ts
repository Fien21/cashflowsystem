import { NextRequest } from "next/server";
import { requireAuth } from "@/server/auth";
import { fundService } from "@/server/services/fund.service";
import { createFundEntrySchema } from "@/server/validators/fund.validator";
import { apiSuccess, handleApiError } from "@/server/lib/api-handler";

interface RouteParams {
  params: Promise<{ slug: string }>;
}

// GET /api/v1/funds/:slug - entries + total for one fund
export async function GET(_req: NextRequest, { params }: RouteParams) {
  try {
    const user = await requireAuth();
    const { slug } = await params;
    const result = await fundService.getFundEntries(user.id, slug);
    return apiSuccess(result);
  } catch (error) {
    return handleApiError(error);
  }
}

// POST /api/v1/funds/:slug - add an entry to a fund
export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    const user = await requireAuth();
    const { slug } = await params;
    const data = createFundEntrySchema.parse(await req.json());
    const ip = req.headers.get("x-forwarded-for") || "local";
    const userAgent = req.headers.get("user-agent");

    const entry = await fundService.addEntry(user.id, slug, data, ip, userAgent);
    return apiSuccess(entry, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
