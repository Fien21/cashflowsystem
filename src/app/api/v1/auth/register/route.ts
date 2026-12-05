import { NextRequest } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import prisma from "@/server/db/prisma";
import { apiSuccess, apiError, handleApiError } from "@/server/lib/api-handler";
import { checkRateLimit } from "@/server/lib/rate-limiter";

const registerSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

const DEFAULT_CATEGORIES = [
  { name: "Donation", type: "INCOME" as const, color: "#10b981", icon: "wallet" },
  { name: "Pickleball", type: "INCOME" as const, color: "#06b6d4", icon: "wallet" },
  { name: "Collection", type: "INCOME" as const, color: "#8b5cf6", icon: "wallet" },
  { name: "Others", type: "INCOME" as const, color: "#f59e0b", icon: "wallet" },
  { name: "Client Invoices & Sales", type: "INCOME" as const, color: "#10b981", icon: "badge-dollar-sign" },
  { name: "Consulting & Services", type: "INCOME" as const, color: "#06b6d4", icon: "briefcase" },
  { name: "Investment & Interest", type: "INCOME" as const, color: "#8b5cf6", icon: "trending-up" },
  { name: "Payroll & Salaries", type: "EXPENSE" as const, color: "#ef4444", icon: "users" },
  { name: "Office & Rent", type: "EXPENSE" as const, color: "#f97316", icon: "building" },
  { name: "Cloud & Software Subscriptions", type: "EXPENSE" as const, color: "#3b82f6", icon: "cpu" },
  { name: "Marketing & Advertising", type: "EXPENSE" as const, color: "#ec4899", icon: "megaphone" },
  { name: "Utilities & Internet", type: "EXPENSE" as const, color: "#eab308", icon: "zap" },
  { name: "Professional Services & Legal", type: "EXPENSE" as const, color: "#64748b", icon: "scale" },
];

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for") || "local";
    checkRateLimit(`register:${ip}`, 5, 60000);

    const body = await req.json();
    const data = registerSchema.parse(body);

    const existingUser = await prisma.user.findUnique({
      where: { email: data.email.toLowerCase().trim() },
    });

    if (existingUser) {
      return apiError("A user with this email already exists.", "CONFLICT", 409);
    }

    const passwordHash = await bcrypt.hash(data.password, 10);

    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name: data.name.trim(),
          email: data.email.toLowerCase().trim(),
          passwordHash,
        },
      });

      // Seed starter categories for user
      await tx.category.createMany({
        data: DEFAULT_CATEGORIES.map((cat) => ({
          userId: user.id,
          name: cat.name,
          type: cat.type,
          color: cat.color,
          icon: cat.icon,
        })),
      });

      // Seed starter operating account
      await tx.account.create({
        data: {
          userId: user.id,
          name: "Main Operating Account",
          type: "BANK",
          currency: "PHP",
          balance: 0,
          initialBalance: 0,
          institution: "Primary Business Bank",
        },
      });

      return user;
    });

    return apiSuccess(
      {
        id: result.id,
        name: result.name,
        email: result.email,
        message: "User registered successfully",
      },
      201
    );
  } catch (error) {
    return handleApiError(error);
  }
}
