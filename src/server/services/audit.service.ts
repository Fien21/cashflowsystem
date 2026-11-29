import prisma from "@/server/db/prisma";
import { AuditAction, Prisma } from "@prisma/client";

export interface LogAuditParams {
  userId?: string | null;
  entity: string;
  entityId: string;
  action: AuditAction;
  beforeJson?: any;
  afterJson?: any;
  ipAddress?: string | null;
  userAgent?: string | null;
  tx?: Prisma.TransactionClient;
}

export class AuditService {
  async log(params: LogAuditParams) {
    const client = params.tx || prisma;
    try {
      return await client.auditLog.create({
        data: {
          userId: params.userId ?? null,
          entity: params.entity,
          entityId: params.entityId,
          action: params.action,
          beforeJson: params.beforeJson ? JSON.parse(JSON.stringify(params.beforeJson)) : undefined,
          afterJson: params.afterJson ? JSON.parse(JSON.stringify(params.afterJson)) : undefined,
          ipAddress: params.ipAddress ?? null,
          userAgent: params.userAgent ?? null,
        },
      });
    } catch (err) {
      console.error("[AuditService] Failed to record audit log:", err);
      // Non-blocking so business transaction isn't halted if audit log table metadata fails
      return null;
    }
  }

  async getLogs(userId: string, options: { page?: number; limit?: number; entity?: string }) {
    const page = Math.max(1, options.page || 1);
    const limit = Math.min(100, Math.max(1, options.limit || 20));
    const skip = (page - 1) * limit;

    const where: Prisma.AuditLogWhereInput = {
      userId,
      ...(options.entity ? { entity: options.entity } : {}),
    };

    const [logs, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.auditLog.count({ where }),
    ]);

    return {
      logs,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}

export const auditService = new AuditService();
