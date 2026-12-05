import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { Prisma } from "@prisma/client";

export type ApiResponse<T = any> = {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
};

export class AppError extends Error {
  statusCode: number;
  code: string;
  details?: any;

  constructor(message: string, statusCode = 400, code = "BAD_REQUEST", details?: any) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export function apiSuccess<T>(data: T, status = 200): NextResponse<ApiResponse<T>> {
  return NextResponse.json(
    {
      success: true,
      data,
    },
    { status }
  );
}

export function apiError(
  message: string,
  code = "BAD_REQUEST",
  status = 400,
  details: any = null
): NextResponse<ApiResponse<null>> {
  return NextResponse.json(
    {
      success: false,
      error: {
        code,
        message,
        ...(details ? { details } : {}),
      },
    },
    { status }
  );
}

export function handleApiError(error: unknown): NextResponse<ApiResponse<null>> {
  console.error("[API Error Handler]:", error);

  if (error instanceof AppError) {
    return apiError(error.message, error.code, error.statusCode, error.details);
  }

  if (error instanceof ZodError) {
    return apiError(
      "Validation failed",
      "VALIDATION_ERROR",
      422,
      error.flatten().fieldErrors
    );
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    switch (error.code) {
      case "P2002":
        return apiError("A unique constraint violation occurred.", "CONFLICT", 409, {
          target: error.meta?.target,
        });
      case "P2025":
        return apiError("Record not found.", "NOT_FOUND", 404);
      case "P2003":
        return apiError("Foreign key constraint violation.", "FOREIGN_KEY_VIOLATION", 400);
      default:
        return apiError(`Database error: ${error.message}`, "DATABASE_ERROR", 500);
    }
  }

  if (error instanceof Error) {
    return apiError(error.message, "INTERNAL_SERVER_ERROR", 500);
  }

  return apiError("An unexpected server error occurred.", "UNKNOWN_ERROR", 500);
}
