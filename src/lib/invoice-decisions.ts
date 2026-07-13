import type { Invoice, Prisma } from "@prisma/client";
import { appendAuditEvent } from "./audit-events";

type TransactionClient = Prisma.TransactionClient;

/**
 * Records one Approval Chain sign-off (ticket #5). `requiredLevels` is the
 * ordered chain for this Invoice's amount (see requiredApprovalLevels); the
 * step being signed now is at index `approvalsCompleted`. The Invoice only
 * reaches terminal `approved` once every level in the chain has signed —
 * intermediate sign-offs advance the counter but leave it `in_approval`, each
 * recorded as its own distinct `level_approved` Audit Event so the full
 * who-approved-at-which-level chain is reconstructable from the Audit Trail.
 *
 * `approvalsCompleted` is read fresh inside the transaction (not from a
 * caller-supplied snapshot) so a Serializable retry re-derives the step from
 * current state rather than re-applying a stale counter — two racing
 * sign-offs advance the chain by two, never overwrite each other at one step.
 */
export async function approveInvoice(
  tx: TransactionClient,
  invoiceId: string,
  approverEmail: string,
  requiredLevels: number[],
) {
  const current = await tx.invoice.findUniqueOrThrow({
    where: { id: invoiceId },
    select: { status: true, approvalsCompleted: true },
  });
  if (current.status !== "in_approval") {
    throw new Error("This invoice is no longer awaiting approval.");
  }

  const stepIndex = current.approvalsCompleted;
  const level = requiredLevels[stepIndex];
  const approvalsCompleted = stepIndex + 1;
  const isFinalStep = approvalsCompleted >= requiredLevels.length;

  const updated = await tx.invoice.update({
    where: { id: invoiceId },
    data: { approvalsCompleted, status: isFinalStep ? "approved" : "in_approval" },
  });

  await appendAuditEvent(tx, {
    eventType: isFinalStep ? "approved" : "level_approved",
    actor: `approver:${approverEmail}`,
    entityType: "invoice",
    entityId: invoiceId,
    before: { status: "in_approval", approvalsCompleted: stepIndex },
    after: { status: updated.status, approvalsCompleted, level },
  });

  return updated;
}

/**
 * Reject → Invoice Status `rejected` (terminal). A rejection at any level of
 * the chain is immediately final — later levels are never consulted, so
 * `approvalsCompleted` is left where it was.
 */
export async function rejectInvoice(
  tx: TransactionClient,
  invoiceId: string,
  approverEmail: string,
  requiredLevels: number[],
) {
  const current = await tx.invoice.findUniqueOrThrow({
    where: { id: invoiceId },
    select: { status: true, approvalsCompleted: true },
  });
  if (current.status !== "in_approval") {
    throw new Error("This invoice is no longer awaiting approval.");
  }

  const level = requiredLevels[current.approvalsCompleted];

  const updated = await tx.invoice.update({
    where: { id: invoiceId },
    data: { status: "rejected" },
  });

  await appendAuditEvent(tx, {
    eventType: "rejected",
    actor: `approver:${approverEmail}`,
    entityType: "invoice",
    entityId: invoiceId,
    before: { status: "in_approval", approvalsCompleted: current.approvalsCompleted },
    after: { status: updated.status, level },
  });

  return updated;
}

/**
 * Override clears an Exception into the Approval Chain (`in_approval`).
 * Recorded as its own Audit Event, distinct from the eventual approve/reject
 * decision (see ADR-0001 and CONTEXT.md's Override entry) — it does not, by
 * itself, approve or reject anything, and the chain begins from step 0.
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
