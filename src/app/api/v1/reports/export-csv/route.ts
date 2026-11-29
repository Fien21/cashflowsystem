import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/server/auth";
import prisma from "@/server/db/prisma";
import { handleApiError } from "@/server/lib/api-handler";

function escapeCsvField(field: unknown): string {
  if (field === null || field === undefined) return "";
  const stringVal = String(field);
  if (stringVal.includes(",") || stringVal.includes('"') || stringVal.includes("\n")) {
    return `"${stringVal.replace(/"/g, '""')}"`;
  }
  return stringVal;
}

export async function GET(_req: NextRequest) {
  try {
    const user = await requireAuth();

    const transactions = await prisma.transaction.findMany({
      where: { userId: user.id },
      include: {
        account: { select: { name: true } },
        category: { select: { name: true } },
      },
      orderBy: { date: "desc" },
    });

    const headers = [
      "ID",
      "Date",
      "Account",
      "Type",
      "Amount",
      "Fee",
      "Category",
      "Payee / Payer",
      "Description",
      "Status",
      "Reference",
    ];

    const rows = transactions.map((tx) => [
      tx.id,
      new Date(tx.date).toISOString().split("T")[0],
      tx.account.name,
      tx.type,
      Number(tx.amount).toFixed(2),
      Number(tx.fee).toFixed(2),
      tx.category?.name || "Uncategorized",
      tx.payeeOrPayer || "",
      tx.description,
      tx.status,
      tx.reference || "",
    ]);

    const csvContent = [
      headers.map(escapeCsvField).join(","),
      ...rows.map((row) => row.map(escapeCsvField).join(",")),
    ].join("\r\n");

    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="cashflow-transactions-${new Date().toISOString().split("T")[0]}.csv"`,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
