import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Cleaning database & initializing clean production-ready state...");

  // 1. Wipe all existing data in reverse dependency order
  await prisma.auditLog.deleteMany();
  await prisma.transaction.deleteMany();
  await prisma.invoiceOrBill.deleteMany();
  await prisma.recurringRule.deleteMany();
  await prisma.budget.deleteMany();
  await prisma.category.deleteMany();
  await prisma.account.deleteMany();
  await prisma.user.deleteMany();

  // 2. Create the Admin User
  const passwordHash = await bcrypt.hash("c@shFlowSystem2026", 10);
  const user = await prisma.user.create({
    data: {
      email: "demo@cashflow.local",
      name: "Finance Director",
      passwordHash,
      role: "ADMIN",
    },
  });

  console.log(`👤 Created admin account: ${user.email} (Password: c@shFlowSystem2026)`);

  // 3. Initialize Standard Category Taxonomy (including client's 4 core funds)
  const categoryDefs = [
    { name: "Donation", type: "INCOME" as const, color: "#10b981", icon: "wallet" },
    { name: "Pickleball", type: "INCOME" as const, color: "#06b6d4", icon: "wallet" },
    { name: "Collection", type: "INCOME" as const, color: "#8b5cf6", icon: "wallet" },
    { name: "Others", type: "INCOME" as const, color: "#f59e0b", icon: "wallet" },
    { name: "Client Invoices & Retainers", type: "INCOME" as const, color: "#10b981", icon: "badge-dollar-sign" },
    { name: "Consulting & Custom Engineering", type: "INCOME" as const, color: "#06b6d4", icon: "briefcase" },
    { name: "Treasury Yield & Interest", type: "INCOME" as const, color: "#8b5cf6", icon: "trending-up" },
    { name: "Other Income", type: "INCOME" as const, color: "#22c55e", icon: "plus-circle" },
    { name: "Payroll & Compensation", type: "EXPENSE" as const, color: "#ef4444", icon: "users" },
    { name: "Office Lease & Facilities", type: "EXPENSE" as const, color: "#f97316", icon: "building" },
    { name: "Cloud Infrastructure & Software", type: "EXPENSE" as const, color: "#3b82f6", icon: "cpu" },
    { name: "Marketing & Growth", type: "EXPENSE" as const, color: "#ec4899", icon: "megaphone" },
    { name: "Utilities & Telephony", type: "EXPENSE" as const, color: "#eab308", icon: "zap" },
    { name: "Legal & Professional Services", type: "EXPENSE" as const, color: "#64748b", icon: "scale" },
    { name: "General & Administrative", type: "EXPENSE" as const, color: "#a855f7", icon: "file-text" },
  ];

  for (const cat of categoryDefs) {
    await prisma.category.create({
      data: {
        userId: user.id,
        name: cat.name,
        type: cat.type,
        color: cat.color,
        icon: cat.icon,
      },
    });
  }

  console.log(`📁 Initialized ${categoryDefs.length} standard categories.`);
  console.log("✨ Zero mock accounts, zero mock transactions. The database is 100% clean & dynamic!");
}

main()
  .catch((e) => {
    console.error("❌ Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
