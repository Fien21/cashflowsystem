import { PrismaClient, Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Starting Cashflow System database seeding (Philippine Peso / PHP)...");

  // 1. Clean existing data in reverse dependency order
  await prisma.auditLog.deleteMany();
  await prisma.transaction.deleteMany();
  await prisma.invoiceOrBill.deleteMany();
  await prisma.recurringRule.deleteMany();
  await prisma.budget.deleteMany();
  await prisma.category.deleteMany();
  await prisma.account.deleteMany();
  await prisma.user.deleteMany();

  // 2. Create Demo User
  const passwordHash = await bcrypt.hash("c@shFlowSystem2026", 10);
  const user = await prisma.user.create({
    data: {
      email: "demo@cashflow.local",
      name: "Finance Director",
      passwordHash,
      role: "ADMIN",
    },
  });

  console.log(`👤 Created user: ${user.email} (Password: c@shFlowSystem2026)`);

  // 3. Create Categories
  const categoryDefs = [
    { name: "Client Invoices & Retainers", type: "INCOME" as const, color: "#10b981", icon: "badge-dollar-sign" },
    { name: "Consulting & Custom Engineering", type: "INCOME" as const, color: "#06b6d4", icon: "briefcase" },
    { name: "Treasury Yield & Interest", type: "INCOME" as const, color: "#8b5cf6", icon: "trending-up" },
    { name: "Payroll & Compensation", type: "EXPENSE" as const, color: "#ef4444", icon: "users" },
    { name: "Office Lease & Facilities", type: "EXPENSE" as const, color: "#f97316", icon: "building" },
    { name: "Cloud Infrastructure & Software", type: "EXPENSE" as const, color: "#3b82f6", icon: "cpu" },
    { name: "Marketing & Growth", type: "EXPENSE" as const, color: "#ec4899", icon: "megaphone" },
    { name: "Utilities & Telephony", type: "EXPENSE" as const, color: "#eab308", icon: "zap" },
    { name: "Legal & Professional Services", type: "EXPENSE" as const, color: "#64748b", icon: "scale" },
  ];

  const categories: Record<string, any> = {};
  for (const cat of categoryDefs) {
    const created = await prisma.category.create({
      data: {
        userId: user.id,
        name: cat.name,
        type: cat.type,
        color: cat.color,
        icon: cat.icon,
      },
    });
    categories[cat.name] = created;
  }

  // 4. Create Philippine Financial Accounts (BDO, BPI, GCash, Metrobank)
  const bdoChecking = await prisma.account.create({
    data: {
      userId: user.id,
      name: "BDO Unibank Commercial Checking",
      type: "BANK",
      currency: "PHP",
      initialBalance: new Prisma.Decimal("485000.00"),
      balance: new Prisma.Decimal("485000.00"),
      institution: "Banco de Oro (BDO)",
      accountNumber: "•••• 4821",
    },
  });

  const bpiTreasury = await prisma.account.create({
    data: {
      userId: user.id,
      name: "BPI High-Yield Corporate Treasury",
      type: "BANK",
      currency: "PHP",
      initialBalance: new Prisma.Decimal("1250000.00"),
      balance: new Prisma.Decimal("1250000.00"),
      institution: "Bank of the Philippine Islands (BPI)",
      accountNumber: "•••• 9104",
    },
  });

  const gcashMerchant = await prisma.account.create({
    data: {
      userId: user.id,
      name: "GCash Enterprise Merchant Wallet",
      type: "EWALLET",
      currency: "PHP",
      initialBalance: new Prisma.Decimal("142500.00"),
      balance: new Prisma.Decimal("142500.00"),
      institution: "GCash (Mynt)",
      accountNumber: "0917 ••• 8490",
    },
  });

  const metrobankCard = await prisma.account.create({
    data: {
      userId: user.id,
      name: "Metrobank Business Visa Platinum",
      type: "CREDIT_CARD",
      currency: "PHP",
      initialBalance: new Prisma.Decimal("34500.00"),
      balance: new Prisma.Decimal("34500.00"),
      institution: "Metrobank",
      accountNumber: "•••• 3008",
    },
  });

  console.log("🏦 Created 4 Philippine financial accounts.");

  // 5. Seed Historical Transactions across past 60 days
  const now = new Date();
  const daysAgo = (d: number) => {
    const dt = new Date(now);
    dt.setDate(dt.getDate() - d);
    return dt;
  };

  const transactionsData = [
    {
      accountId: bdoChecking.id,
      categoryId: categories["Client Invoices & Retainers"].id,
      type: "INFLOW" as const,
      amount: new Prisma.Decimal("185000.00"),
      fee: new Prisma.Decimal("0.00"),
      date: daysAgo(45),
      description: "Ayala Commercial Projects - Monthly Retainer",
      payeeOrPayer: "Ayala Commercial Corp",
      status: "POSTED" as const,
      reference: "INV-PH-2026-081",
    },
    {
      accountId: bdoChecking.id,
      categoryId: categories["Payroll & Compensation"].id,
      type: "OUTFLOW" as const,
      amount: new Prisma.Decimal("95000.00"),
      fee: new Prisma.Decimal("150.00"),
      date: daysAgo(42),
      description: "Mid-Month Team Payroll - BDO Auto-Credit",
      payeeOrPayer: "Staff Payroll Disbursement",
      status: "POSTED" as const,
      reference: "PAY-10492",
    },
    {
      accountId: metrobankCard.id,
      categoryId: categories["Cloud Infrastructure & Software"].id,
      type: "OUTFLOW" as const,
      amount: new Prisma.Decimal("8400.00"),
      fee: new Prisma.Decimal("0.00"),
      date: daysAgo(38),
      description: "AWS Cloud Infrastructure - Manila Edge & RDS",
      payeeOrPayer: "Amazon Web Services",
      status: "POSTED" as const,
      reference: "AWS-91823",
    },
    {
      accountId: bdoChecking.id,
      categoryId: categories["Office Lease & Facilities"].id,
      type: "OUTFLOW" as const,
      amount: new Prisma.Decimal("38000.00"),
      fee: new Prisma.Decimal("0.00"),
      date: daysAgo(35),
      description: "BGC Corporate Office Lease - Commercial Tower",
      payeeOrPayer: "Megaworld Commercial",
      status: "POSTED" as const,
      reference: "RENT-NOV-26",
    },
    {
      accountId: gcashMerchant.id,
      categoryId: categories["Consulting & Custom Engineering"].id,
      type: "INFLOW" as const,
      amount: new Prisma.Decimal("120000.00"),
      fee: new Prisma.Decimal("1800.00"),
      date: daysAgo(28),
      description: "Makati Fintech Advisory - Milestone Settlement",
      payeeOrPayer: "Makati Tech Partners",
      status: "POSTED" as const,
      reference: "GCASH-SETTLE-819",
    },
    {
      accountId: bdoChecking.id,
      categoryId: categories["Payroll & Compensation"].id,
      type: "OUTFLOW" as const,
      amount: new Prisma.Decimal("95000.00"),
      fee: new Prisma.Decimal("150.00"),
      date: daysAgo(26),
      description: "End-of-Month Team Payroll - BDO Auto-Credit",
      payeeOrPayer: "Staff Payroll Disbursement",
      status: "POSTED" as const,
      reference: "PAY-10518",
    },
    {
      accountId: metrobankCard.id,
      categoryId: categories["Marketing & Growth"].id,
      type: "OUTFLOW" as const,
      amount: new Prisma.Decimal("14500.00"),
      fee: new Prisma.Decimal("0.00"),
      date: daysAgo(20),
      description: "Google Ads & Meta B2B Regional Campaigns",
      payeeOrPayer: "Google Asia Pacific",
      status: "POSTED" as const,
      reference: "GOOG-ADS-719",
    },
    {
      accountId: bpiTreasury.id,
      categoryId: categories["Treasury Yield & Interest"].id,
      type: "INFLOW" as const,
      amount: new Prisma.Decimal("5200.00"),
      fee: new Prisma.Decimal("0.00"),
      date: daysAgo(15),
      description: "Monthly Money Market Treasury Yield Deposit",
      payeeOrPayer: "BPI Asset Management",
      status: "POSTED" as const,
      reference: "INT-2026-11",
    },
    {
      accountId: bdoChecking.id,
      categoryId: categories["Payroll & Compensation"].id,
      type: "OUTFLOW" as const,
      amount: new Prisma.Decimal("95000.00"),
      fee: new Prisma.Decimal("150.00"),
      date: daysAgo(12),
      description: "Mid-Month Team Payroll - BDO Auto-Credit",
      payeeOrPayer: "Staff Payroll Disbursement",
      status: "POSTED" as const,
      reference: "PAY-10542",
    },
    {
      accountId: bdoChecking.id,
      categoryId: categories["Office Lease & Facilities"].id,
      type: "OUTFLOW" as const,
      amount: new Prisma.Decimal("38000.00"),
      fee: new Prisma.Decimal("0.00"),
      date: daysAgo(5),
      description: "BGC Corporate Office Lease - Commercial Tower",
      payeeOrPayer: "Megaworld Commercial",
      status: "POSTED" as const,
      reference: "RENT-DEC-26",
    },
    {
      accountId: metrobankCard.id,
      categoryId: categories["Cloud Infrastructure & Software"].id,
      type: "OUTFLOW" as const,
      amount: new Prisma.Decimal("5100.00"),
      fee: new Prisma.Decimal("0.00"),
      date: daysAgo(3),
      description: "GitHub Enterprise, Figma & Slack Workspace",
      payeeOrPayer: "GitHub Inc",
      status: "POSTED" as const,
      reference: "GH-81923",
    },
    {
      accountId: bdoChecking.id,
      categoryId: categories["Client Invoices & Retainers"].id,
      type: "INFLOW" as const,
      amount: new Prisma.Decimal("225000.00"),
      fee: new Prisma.Decimal("0.00"),
      date: daysAgo(1),
      description: "Robinsons Retail Corp - Enterprise Platform Delivery",
      payeeOrPayer: "Robinsons Retail Corp",
      status: "POSTED" as const,
      reference: "INV-PH-2026-092",
    },
  ];

  for (const t of transactionsData) {
    await prisma.transaction.create({
      data: {
        userId: user.id,
        ...t,
      },
    });
  }

  console.log(`💳 Seeded ${transactionsData.length} Philippine Peso ledger transactions.`);

  // 6. Create Recurring Automation Rules
  const recurringRules = [
    {
      accountId: bdoChecking.id,
      categoryId: categories["Office Lease & Facilities"].id,
      type: "OUTFLOW" as const,
      amount: new Prisma.Decimal("38000.00"),
      frequency: "MONTHLY" as const,
      interval: 1,
      startDate: new Date(),
      nextDueDate: daysAgo(-25),
      description: "BGC Corporate Office Rent Lease",
      payeeOrPayer: "Megaworld Commercial",
    },
    {
      accountId: bdoChecking.id,
      categoryId: categories["Payroll & Compensation"].id,
      type: "OUTFLOW" as const,
      amount: new Prisma.Decimal("95000.00"),
      frequency: "BIWEEKLY" as const,
      interval: 1,
      startDate: new Date(),
      nextDueDate: daysAgo(-7),
      description: "Bi-Weekly Core Engineering Payroll",
      payeeOrPayer: "Staff Payroll Disbursement",
    },
    {
      accountId: metrobankCard.id,
      categoryId: categories["Cloud Infrastructure & Software"].id,
      type: "OUTFLOW" as const,
      amount: new Prisma.Decimal("8500.00"),
      frequency: "MONTHLY" as const,
      interval: 1,
      startDate: new Date(),
      nextDueDate: daysAgo(-12),
      description: "AWS Cloud Infrastructure Cluster",
      payeeOrPayer: "Amazon Web Services",
    },
    {
      accountId: bdoChecking.id,
      categoryId: categories["Client Invoices & Retainers"].id,
      type: "INFLOW" as const,
      amount: new Prisma.Decimal("185000.00"),
      frequency: "MONTHLY" as const,
      interval: 1,
      startDate: new Date(),
      nextDueDate: daysAgo(-15),
      description: "Ayala Commercial Monthly Retainer",
      payeeOrPayer: "Ayala Commercial Corp",
    },
  ];

  for (const rule of recurringRules) {
    await prisma.recurringRule.create({
      data: {
        userId: user.id,
        ...rule,
        isActive: true,
      },
    });
  }

  console.log(`🔄 Seeded ${recurringRules.length} active recurring rules.`);

  // 7. Seed Invoices & Bills (AR / AP)
  const invoicesBills = [
    {
      type: "INVOICE" as const,
      counterparty: "Makati Financial Technologies",
      invoiceNumber: "INV-PH-2026-104",
      amount: new Prisma.Decimal("148000.00"),
      issueDate: daysAgo(10),
      dueDate: daysAgo(-8),
      status: "PENDING" as const,
      notes: "Custom payment gateway integration Phase 2 delivery.",
      categoryId: categories["Client Invoices & Retainers"].id,
    },
    {
      type: "INVOICE" as const,
      counterparty: "Cebu Digital Holdings",
      invoiceNumber: "INV-PH-2026-105",
      amount: new Prisma.Decimal("92000.00"),
      issueDate: daysAgo(5),
      dueDate: daysAgo(-18),
      status: "PENDING" as const,
      notes: "Quarterly cloud migration advisory retainer.",
      categoryId: categories["Consulting & Custom Engineering"].id,
    },
    {
      type: "BILL" as const,
      counterparty: "Sycip Salazar Hernandez Legal",
      invoiceNumber: "BILL-PH-2026-881",
      amount: new Prisma.Decimal("34000.00"),
      issueDate: daysAgo(15),
      dueDate: daysAgo(-10),
      status: "PENDING" as const,
      notes: "Year-end tax structure review and compliance audit.",
      categoryId: categories["Legal & Professional Services"].id,
    },
    {
      type: "BILL" as const,
      counterparty: "PLDT Enterprise Dedicated Fiber",
      invoiceNumber: "BILL-PH-2026-724",
      amount: new Prisma.Decimal("12500.00"),
      issueDate: daysAgo(25),
      dueDate: daysAgo(3),
      status: "OVERDUE" as const,
      notes: "1 Gbps high-availability redundant optical line.",
      categoryId: categories["Utilities & Telephony"].id,
    },
  ];

  for (const item of invoicesBills) {
    await prisma.invoiceOrBill.create({
      data: {
        userId: user.id,
        ...item,
      },
    });
  }

  console.log(`📑 Seeded ${invoicesBills.length} AR/AP invoices and bills.`);

  // 8. Seed Monthly Budgets
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();
  const startOfMonth = new Date(Date.UTC(currentYear, currentMonth, 1));
  const endOfMonth = new Date(Date.UTC(currentYear, currentMonth + 1, 0, 23, 59, 59, 999));

  const budgets = [
    {
      categoryId: categories["Payroll & Compensation"].id,
      amount: new Prisma.Decimal("220000.00"),
      period: "MONTHLY" as const,
    },
    {
      categoryId: categories["Office Lease & Facilities"].id,
      amount: new Prisma.Decimal("45000.00"),
      period: "MONTHLY" as const,
    },
    {
      categoryId: categories["Cloud Infrastructure & Software"].id,
      amount: new Prisma.Decimal("20000.00"),
      period: "MONTHLY" as const,
    },
    {
      categoryId: categories["Marketing & Growth"].id,
      amount: new Prisma.Decimal("30000.00"),
      period: "MONTHLY" as const,
    },
  ];

  for (const b of budgets) {
    await prisma.budget.create({
      data: {
        userId: user.id,
        categoryId: b.categoryId,
        amount: b.amount,
        period: b.period,
        startDate: startOfMonth,
        endDate: endOfMonth,
      },
    });
  }

  console.log(`📊 Seeded ${budgets.length} category budgets.`);

  // 9. Initial Audit Log
  await prisma.auditLog.create({
    data: {
      userId: user.id,
      entity: "SYSTEM",
      entityId: user.id,
      action: "CREATE",
      afterJson: { message: "System initialized with Philippine Peso (PHP) production starter ledger." },
    },
  });

  console.log("✅ Seed completed successfully with Philippine Peso (PHP) standard!");
}

main()
  .catch((e) => {
    console.error("❌ Seeding failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
