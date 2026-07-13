import type { Prisma } from "@prisma/client";
import { listApprovalRules } from "./approval-rules";
import { getApproversByDoaLevel } from "./approvers";
import { appendAuditEvent } from "./audit-events";
import { invoiceAmountCents, requiredDoaLevel } from "./doa-rules";
import { prisma } from "./prisma";

type TransactionClient = Prisma.TransactionClient;

export interface EscalationTarget {
  /** The DOA Level whose Approver is responsible for this amount. */
  level: number;
  /** The band's human name (e.g. "Finance Director"). */
  roleName: string;
  /** The responsible Approver, if one is seeded at that level. */
  approverEmail: string | null;
  approverName: string | null;
}

type NamedRule = { level: number; maxAmountCents: number | null; name: string };

/** The human name of the DOA band an amount falls into (e.g. "Finance Director"). */
export function bandName(amountCents: number, rules: NamedRule[]): string {
  const level = requiredDoaLevel(amountCents, rules);
  return rules.find((rule) => rule.level === level)?.name ?? `Level ${level}`;
}

/**
 * Resolves who an Exception should be Escalated to: the Approver holding the
 * DOA Level the Invoice's amount requires (see CONTEXT.md's Escalation
 * entry). The band name comes from the approval_rules row; the Approver is
 * the one seeded at that level, if any.
 */
export async function getEscalationTarget(amountCents: number): Promise<EscalationTarget> {
  const rules = await listApprovalRules();
  const level = requiredDoaLevel(amountCents, rules);
  const approver = (await getApproversByDoaLevel(level))[0] ?? null;

  return {
    level,
    roleName: bandName(amountCents, rules),
    approverEmail: approver?.email ?? null,
    approverName: approver?.name ?? null,
  };
}

/** Resolves the Escalation target directly from an Invoice's billed amount. */
export function getEscalationTargetForInvoice(invoice: {
  quantityBilled: number;
  unitPriceBilledCents: number;
}): Promise<EscalationTarget> {
  return getEscalationTarget(invoiceAmountCents(invoice));
}

/**
 * Records an AP Clerk Escalating an open Exception to the responsible
 * Approver (ticket #6). It flags the Invoice as escalated and appends a
 * distinct `escalated` Audit Event — but never changes `status` or clears the
 * Exception (CONTEXT.md: Escalation "only routes attention"), and carries no
 * Override authority. Status/escalatedAt are re-read inside the transaction so
 * a Serializable retry can't double-escalate.
 */
export async function recordEscalation(
  tx: TransactionClient,
  invoiceId: string,
  apClerkEmail: string,
  target: EscalationTarget,
) {
  const current = await tx.invoice.findUniqueOrThrow({
    where: { id: invoiceId },
    select: { status: true, escalatedAt: true },
  });
  if (current.status !== "exception") {
    throw new Error("Only an open Exception can be escalated.");
  }
  if (current.escalatedAt) {
    throw new Error("This Exception has already been escalated.");
  }

  const updated = await tx.invoice.update({
    where: { id: invoiceId },
    data: { escalatedAt: new Date() },
  });

  await appendAuditEvent(tx, {
    eventType: "escalated",
    actor: `ap-clerk:${apClerkEmail}`,
    entityType: "invoice",
    entityId: invoiceId,
    before: { status: "exception" },
    after: {
      status: updated.status,
      escalatedToLevel: target.level,
      escalatedToRole: target.roleName,
      escalatedToApprover: target.approverEmail,
    },
  });

  return updated;
}

/** All Invoices, newest first, for the AP Clerk's cross-band monitor (ticket #6). */
export function listApClerkMonitor() {
  return prisma.invoice.findMany({
    include: { purchaseOrder: true, vendor: true },
    orderBy: { submittedAt: "desc" },
  });
}
