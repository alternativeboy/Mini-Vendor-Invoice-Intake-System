"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { listApprovalRules } from "@/lib/approval-rules";
import { withSerializableRetry } from "@/lib/audit-events";
import { invoiceAmountCents, requiredDoaLevel } from "@/lib/doa-rules";
import { approveInvoice, overrideInvoiceException, rejectInvoice } from "@/lib/invoice-decisions";
import { prisma } from "@/lib/prisma";

async function requireApproverForInvoice(invoiceId: string, expectedStatus: "in_approval" | "exception") {
  const session = await auth();
  if (session?.user?.role !== "approver" || typeof session.user.doaLevel !== "number") {
    throw new Error("Only an Approver can perform this action.");
  }

  const invoice = await prisma.invoice.findUnique({ where: { id: invoiceId } });
  if (!invoice || invoice.status !== expectedStatus) {
    throw new Error("This invoice is not awaiting that action.");
  }

  const rules = await listApprovalRules();
  if (requiredDoaLevel(invoiceAmountCents(invoice), rules) > session.user.doaLevel) {
    throw new Error("This invoice is outside your DOA level.");
  }

  return { invoice, approverEmail: session.user.email as string };
}

function revalidateAfterDecision() {
  revalidatePath("/approvals");
  revalidatePath("/invoices");
}

export async function approveInvoiceAction(invoiceId: string) {
  const { invoice, approverEmail } = await requireApproverForInvoice(invoiceId, "in_approval");
  await withSerializableRetry((tx) => approveInvoice(tx, invoice.id, approverEmail));
  revalidateAfterDecision();
}

export async function rejectInvoiceAction(invoiceId: string) {
  const { invoice, approverEmail } = await requireApproverForInvoice(invoiceId, "in_approval");
  await withSerializableRetry((tx) => rejectInvoice(tx, invoice.id, approverEmail));
  revalidateAfterDecision();
}

export async function overrideInvoiceAction(invoiceId: string) {
  const { invoice, approverEmail } = await requireApproverForInvoice(invoiceId, "exception");
  await withSerializableRetry((tx) => overrideInvoiceException(tx, invoice, approverEmail));
  revalidateAfterDecision();
}
