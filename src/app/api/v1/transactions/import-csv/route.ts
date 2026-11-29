import { NextRequest } from "next/server";
import { requireAuth } from "@/server/auth";
import prisma from "@/server/db/prisma";
import { Prisma, TransactionType } from "@prisma/client";
import { apiSuccess, apiError, handleApiError } from "@/server/lib/api-handler";
import { auditService } from "@/server/services/audit.service";

interface ParsedCsvRow {
  date: Date;
  type: TransactionType;
  amount: number;
  description: string;
  payeeOrPayer?: string;
  reference?: string;
}

function parseCsv(csvText: string): ParsedCsvRow[] {
  const lines = csvText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length < 2) return [];

  const headers = lines[0].toLowerCase().split(",").map((h) => h.replace(/["\s]/g, ""));
  const dateIdx = headers.findIndex((h) => h.includes("date"));
  const amountIdx = headers.findIndex((h) => h.includes("amount"));
  const typeIdx = headers.findIndex((h) => h.includes("type"));
  const descIdx = headers.findIndex((h) => h.includes("desc") || h.includes("narrative"));
  const payeeIdx = headers.findIndex((h) => h.includes("payee") || h.includes("payer") || h.includes("name"));
  const refIdx = headers.findIndex((h) => h.includes("ref"));

  if (dateIdx === -1 || amountIdx === -1 || descIdx === -1) {
    throw new Error("CSV must contain at least 'Date', 'Amount', and 'Description' columns.");
  }

  const results: ParsedCsvRow[] = [];

  for (let i = 1; i < lines.length; i++) {
    const rawCols = lines[i].split(",").map((c) => c.replace(/^"|"$/g, "").trim());
    if (rawCols.length <= 1) continue;

    const rawDate = rawCols[dateIdx];
    const rawAmount = parseFloat(rawCols[amountIdx]);
    const rawDesc = rawCols[descIdx];

    if (!rawDate || isNaN(rawAmount)) continue;

    const parsedDate = new Date(rawDate);
    if (isNaN(parsedDate.getTime())) continue;

    let type: TransactionType = "OUTFLOW";
    if (typeIdx !== -1 && rawCols[typeIdx]) {
      const t = rawCols[typeIdx].toUpperCase();
      if (t === "INFLOW" || t === "CREDIT" || t === "DEPOSIT" || t === "INCOME") {
        type = "INFLOW";
      } else if (t === "TRANSFER") {
        type = "TRANSFER";
      }
    } else {
      type = rawAmount >= 0 ? "INFLOW" : "OUTFLOW";
    }

    results.push({
      date: parsedDate,
      type,
      amount: Math.abs(rawAmount),
      description: rawDesc || "Imported statement entry",
      payeeOrPayer: payeeIdx !== -1 ? rawCols[payeeIdx] : undefined,
      reference: refIdx !== -1 ? rawCols[refIdx] : undefined,
    });
  }

  return results;
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();
    let csvData = "";
    let accountId = "";

    const contentType = req.headers.get("content-type") || "";

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      accountId = (formData.get("accountId") as string) || "";
      const file = formData.get("file") as File;
      if (!file) {
        return apiError("CSV file is required", "MISSING_FILE", 400);
      }
      csvData = await file.text();
    } else {
      const body = await req.json();
      accountId = body.accountId;
      csvData = body.csvData;
    }

    if (!accountId) {
      return apiError("Account ID is required for statement import", "MISSING_ACCOUNT", 400);
    }

    // Verify account ownership
    const account = await prisma.account.findFirst({
      where: { id: accountId, userId: user.id, isActive: true },
    });

    if (!account) {
      return apiError("Target account not found or inactive", "ACCOUNT_NOT_FOUND", 404);
    }

    const rows = parseCsv(csvData);
    if (rows.length === 0) {
      return apiError("No valid transaction rows found in CSV", "EMPTY_CSV", 400);
    }

    let importedCount = 0;
    let skippedDuplicates = 0;

    await prisma.$transaction(async (tx) => {
      let balanceChange = new Prisma.Decimal(0);

      for (const row of rows) {
        const amountDec = new Prisma.Decimal(row.amount.toFixed(2));

        // Deduplication check: check if transaction with same accountId, date, amount, description exists
        const existing = await tx.transaction.findFirst({
          where: {
            userId: user.id,
            accountId,
            amount: amountDec,
            date: row.date,
            description: row.description,
          },
        });

        if (existing) {
          skippedDuplicates++;
          continue;
        }

        // Create transaction
        await tx.transaction.create({
          data: {
            userId: user.id,
            accountId,
            type: row.type,
            amount: amountDec,
            fee: new Prisma.Decimal(0),
            date: row.date,
            description: row.description,
            payeeOrPayer: row.payeeOrPayer || null,
            reference: row.reference || "CSV-IMPORT",
            status: "POSTED",
          },
        });

        if (row.type === "INFLOW") {
          balanceChange = balanceChange.add(amountDec);
        } else if (row.type === "OUTFLOW") {
          balanceChange = balanceChange.sub(amountDec);
        }

        importedCount++;
      }

      // Update account balance
      if (importedCount > 0) {
        await tx.account.update({
          where: { id: accountId },
          data: { balance: account.balance.add(balanceChange) },
        });

        // Audit log
        await auditService.log({
          userId: user.id,
          entity: "TRANSACTION",
          entityId: accountId,
          action: "IMPORT",
          afterJson: { importedCount, skippedDuplicates, accountId },
          tx,
        });
      }
    });

    return apiSuccess({
      totalProcessed: rows.length,
      importedCount,
      skippedDuplicates,
      accountName: account.name,
      message: `Successfully imported ${importedCount} transactions (${skippedDuplicates} duplicates skipped).`,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
