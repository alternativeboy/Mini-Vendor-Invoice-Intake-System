"use server";

import { revalidatePath } from "next/cache";
import { listApprovalRules } from "@/lib/approval-rules";
import { withSerializableRetry } from "@/lib/audit-events";
import { requireRole } from "@/lib/authz";
import { getCurrentViewer } from "@/lib/current-viewer";
import {
  actionableApprovalLevel,
  invoiceAmountCents,
  requiredApprovalLevels,
} from "@/lib/doa-rules";
import { approveInvoice, overrideInvoiceException, rejectInvoice } from "@/lib/invoice-decisions";
import { prisma } from "@/lib/prisma";

async function requireApproverForInvoice(invoiceId: string, expectedStatus: "in_approval" | "exception") {
  const viewer = requireRole(
    await getCurrentViewer(),
    "approver",
    "Only an Approver can perform this action.",
  );

  const invoice = await prisma.invoice.findUnique({ where: { id: invoiceId } });
  if (!invoice || invoice.status !== expectedStatus) {
    throw new Error("This invoice is not awaiting that action.");
  }

  const rules = await listApprovalRules();
  if (actionableApprovalLevel(invoice, rules) > viewer.doaLevel) {
    throw new Error("This invoice is outside your DOA level for its current step.");
  }

  return { invoice, approverEmail: viewer.email, rules };
}

function revalidateAfterDecision() {
  revalidatePath("/approvals");
  revalidatePath("/invoices");
}

export async function approveInvoiceAction(invoiceId: string) {
  const { invoice, approverEmail, rules } = await requireApproverForInvoice(invoiceId, "in_approval");
  const requiredLevels = requiredApprovalLevels(invoiceAmountCents(invoice), rules);
  await withSerializableRetry((tx) => approveInvoice(tx, invoice.id, approverEmail, requiredLevels));
  revalidateAfterDecision();
}

export async function rejectInvoiceAction(invoiceId: string) {
  const { invoice, approverEmail, rules } = await requireApproverForInvoice(invoiceId, "in_approval");
  const requiredLevels = requiredApprovalLevels(invoiceAmountCents(invoice), rules);
  await withSerializableRetry((tx) => rejectInvoice(tx, invoice.id, approverEmail, requiredLevels));
  revalidateAfterDecision();
}

export async function overrideInvoiceAction(invoiceId: string) {
  const { invoice, approverEmail } = await requireApproverForInvoice(invoiceId, "exception");
  await withSerializableRetry((tx) => overrideInvoiceException(tx, invoice, approverEmail));
  revalidateAfterDecision();
}
