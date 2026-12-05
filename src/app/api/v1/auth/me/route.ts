import { NextRequest } from "next/server";
import { requireAuth } from "@/server/auth";
import prisma from "@/server/db/prisma";
import { apiSuccess, handleApiError } from "@/server/lib/api-handler";

export async function GET(_req: NextRequest) {
  try {
    const user = await requireAuth();

    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        _count: {
          select: {
            accounts: true,
            transactions: true,
            budgets: true,
          },
        },
      },
    });

    return apiSuccess(dbUser);
  } catch (error) {
    return handleApiError(error);
  }
}
