import { listApprovalRules } from "./approval-rules";
import { actionableApprovalLevel } from "./doa-rules";
import { prisma } from "./prisma";

/**
 * An Approver's queue: Invoices they can act on right now — those awaiting a
 * decision (`in_approval`) or an Override (`exception`) whose *currently
 * actionable* DOA Level is at or below theirs. For a multi-level chain this
 * is the current step's level, so an Invoice climbs out of a lower-level
 * Approver's queue once it advances past their tier (ticket #5).
 */
export async function listApproverQueue(doaLevel: number) {
  const rules = await listApprovalRules();

  const invoices = await prisma.invoice.findMany({
    where: { status: { in: ["in_approval", "exception"] } },
    include: { purchaseOrder: true, vendor: true },
    orderBy: { submittedAt: "asc" },
  });

  return invoices.filter((invoice) => actionableApprovalLevel(invoice, rules) <= doaLevel);
}
