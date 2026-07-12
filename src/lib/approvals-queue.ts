import { listApprovalRules } from "./approval-rules";
import { invoiceAmountCents, requiredDoaLevel } from "./doa-rules";
import { prisma } from "./prisma";

/**
 * An Approver's queue: Invoices awaiting their action (matched-and-routed
 * `in_approval`, or `exception` awaiting Override), scoped to amounts at or
 * below their DOA Level (see CONTEXT.md's DOA Level entry).
 */
export async function listApproverQueue(doaLevel: number) {
  const rules = await listApprovalRules();

  const invoices = await prisma.invoice.findMany({
    where: { status: { in: ["in_approval", "exception"] } },
    include: { purchaseOrder: true, vendor: true },
    orderBy: { submittedAt: "asc" },
  });

  return invoices.filter(
    (invoice) => requiredDoaLevel(invoiceAmountCents(invoice), rules) <= doaLevel,
  );
}
