import type { Invoice, Prisma } from "@prisma/client";
import { appendAuditEvent } from "./audit-events";

type TransactionClient = Prisma.TransactionClient;

/** Approve → Invoice Status `approved` (terminal). See CONTEXT.md's Approver entry. */
export async function approveInvoice(
  tx: TransactionClient,
  invoiceId: string,
  approverEmail: string,
) {
  const updated = await tx.invoice.update({
    where: { id: invoiceId },
    data: { status: "approved" },
  });

  await appendAuditEvent(tx, {
    eventType: "approved",
    actor: `approver:${approverEmail}`,
    entityType: "invoice",
    entityId: invoiceId,
    before: { status: "in_approval" },
    after: { status: updated.status },
  });

  return updated;
}

/** Reject → Invoice Status `rejected` (terminal). See CONTEXT.md's Approver entry. */
export async function rejectInvoice(
  tx: TransactionClient,
  invoiceId: string,
  approverEmail: string,
) {
  const updated = await tx.invoice.update({
    where: { id: invoiceId },
    data: { status: "rejected" },
  });

  await appendAuditEvent(tx, {
    eventType: "rejected",
    actor: `approver:${approverEmail}`,
    entityType: "invoice",
    entityId: invoiceId,
    before: { status: "in_approval" },
    after: { status: updated.status },
  });

  return updated;
}

/**
 * Override clears an Exception into the Approval Chain (`in_approval`).
 * Recorded as its own Audit Event, distinct from the eventual approve/reject
 * decision (see ADR-0001 and CONTEXT.md's Override entry) — it does not, by
 * itself, approve or reject anything.
 */
export async function overrideInvoiceException(
  tx: TransactionClient,
  invoice: Pick<Invoice, "id" | "exceptionReason">,
  approverEmail: string,
) {
  const updated = await tx.invoice.update({
    where: { id: invoice.id },
    data: { status: "in_approval" },
  });

  await appendAuditEvent(tx, {
    eventType: "override",
    actor: `approver:${approverEmail}`,
    entityType: "invoice",
    entityId: invoice.id,
    before: { status: "exception", reason: invoice.exceptionReason },
    after: { status: updated.status },
  });

  return updated;
}
