import prisma from "@/server/db/prisma";
import { AppError } from "@/server/lib/api-handler";
import { auditService } from "./audit.service";
import {
  CreateCategoryInput,
  UpdateCategoryInput,
} from "@/server/validators/category.validator";

export class CategoryService {
  async getCategories(userId: string) {
    return await prisma.category.findMany({
      where: {
        OR: [{ userId }, { userId: null }],
      },
      orderBy: [{ type: "asc" }, { name: "asc" }],
      include: {
        _count: {
          select: { transactions: true, budgets: true },
        },
      },
    });
  }

  async createCategory(
    userId: string,
    input: CreateCategoryInput,
    meta?: { ipAddress?: string; userAgent?: string }
  ) {
    const existing = await prisma.category.findFirst({
      where: {
        name: { equals: input.name.trim(), mode: "insensitive" },
        OR: [{ userId }, { userId: null }],
      },
    });

    if (existing) {
      throw new AppError("A category with this name already exists", 409, "CATEGORY_EXISTS");
    }

    const category = await prisma.$transaction(async (tx) => {
      const created = await tx.category.create({
        data: {
          userId,
          name: input.name.trim(),
          type: input.type,
          color: input.color || "#64748b",
          icon: input.icon || "tag",
        },
      });

      await auditService.log({
        userId,
        entity: "CATEGORY",
        entityId: created.id,
        action: "CREATE",
        afterJson: created,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        tx,
      });

      return created;
    });

    return category;
  }

  async updateCategory(
    userId: string,
    id: string,
    input: UpdateCategoryInput,
    meta?: { ipAddress?: string; userAgent?: string }
  ) {
    return await prisma.$transaction(async (tx) => {
      const existing = await tx.category.findFirst({
        where: { id, userId },
      });

      if (!existing) {
        throw new AppError("Category not found or cannot modify default category", 404, "NOT_FOUND");
      }

      const updated = await tx.category.update({
        where: { id },
        data: {
          ...(input.name ? { name: input.name.trim() } : {}),
          ...(input.type ? { type: input.type } : {}),
          ...(input.color ? { color: input.color } : {}),
          ...(input.icon ? { icon: input.icon } : {}),
        },
      });

      await auditService.log({
        userId,
        entity: "CATEGORY",
        entityId: id,
        action: "UPDATE",
        beforeJson: existing,
        afterJson: updated,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        tx,
      });

      return updated;
    });
  }

  async deleteCategory(
    userId: string,
    id: string,
    meta?: { ipAddress?: string; userAgent?: string }
  ) {
    return await prisma.$transaction(async (tx) => {
      const existing = await tx.category.findFirst({
        where: { id, userId },
        include: {
          _count: { select: { transactions: true } },
        },
      });

      if (!existing) {
        throw new AppError("Category not found or is a system default", 404, "NOT_FOUND");
      }

      if (existing._count.transactions > 0) {
        throw new AppError(
          "Cannot delete category that is currently linked to transactions",
          400,
          "CATEGORY_IN_USE"
        );
      }

      await tx.category.delete({ where: { id } });

      await auditService.log({
        userId,
        entity: "CATEGORY",
        entityId: id,
        action: "DELETE",
        beforeJson: existing,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        tx,
      });

      return { id, message: "Category deleted successfully" };
    });
  }
}

export const categoryService = new CategoryService();
