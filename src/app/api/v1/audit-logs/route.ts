import { NextRequest } from "next/server";
import { requireAuth } from "@/server/auth";
import { auditService } from "@/server/services/audit.service";
import { apiSuccess, handleApiError } from "@/server/lib/api-handler";

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth();
    const url = new URL(req.url);

    const page = url.searchParams.get("page") ? parseInt(url.searchParams.get("page")!, 10) : 1;
    const limit = url.searchParams.get("limit") ? parseInt(url.searchParams.get("limit")!, 10) : 25;
    const entity = url.searchParams.get("entity") || undefined;

    const logs = await auditService.getLogs(user.id, { page, limit, entity });
    return apiSuccess(logs, 200);
  } catch (error) {
    return handleApiError(error);
  }
}
