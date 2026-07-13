"use server";

import { revalidatePath } from "next/cache";
import { withSerializableRetry } from "@/lib/audit-events";
import { requireRole } from "@/lib/authz";
import { getCurrentViewer } from "@/lib/current-viewer";
import { getEscalationTargetForInvoice, recordEscalation } from "@/lib/escalation";
import { prisma } from "@/lib/prisma";

export async function escalateInvoiceAction(invoiceId: string) {
  // Server-side role enforcement: only an AP Clerk may Escalate. An Approver,
  // Vendor, or Auditor calling this is rejected here, not just hidden in nav.
  const viewer = requireRole(
    await getCurrentViewer(),
    "ap-clerk",
    "Only an AP Clerk can escalate an exception.",
  );

  const invoice = await prisma.invoice.findUnique({ where: { id: invoiceId } });
  if (!invoice || invoice.status !== "exception") {
    throw new Error("Only an open exception can be escalated.");
  }

  const target = await getEscalationTargetForInvoice(invoice);
  await withSerializableRetry((tx) => recordEscalation(tx, invoice.id, viewer.email, target));

  revalidatePath("/ap-clerk");
  revalidatePath("/audit");
}
