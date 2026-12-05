import { NextRequest } from "next/server";
import { requireAuth } from "@/server/auth";
import { categoryService } from "@/server/services/category.service";
import { createCategorySchema } from "@/server/validators/category.validator";
import { apiSuccess, handleApiError } from "@/server/lib/api-handler";

export async function GET(_req: NextRequest) {
  try {
    const user = await requireAuth();
    const categories = await categoryService.getCategories(user.id);
    return apiSuccess(categories, 200);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();
    const body = await req.json();
    const data = createCategorySchema.parse(body);

    const ip = req.headers.get("x-forwarded-for") || "local";
    const userAgent = req.headers.get("user-agent") || undefined;

    const category = await categoryService.createCategory(user.id, data, {
      ipAddress: ip,
      userAgent,
    });

    return apiSuccess(category, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
