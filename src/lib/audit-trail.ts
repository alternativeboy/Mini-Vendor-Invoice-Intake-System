import { prisma } from "./prisma";

export interface AuditTrailRow {
  id: string;
  createdAt: Date;
  eventType: string;
  actor: string;
  entityType: string;
  entityId: string;
  /** The referenced Invoice's number, when the event is about an invoice. */
  invoiceNumber: string | null;
  before: unknown;
  after: unknown;
  prevHash: string | null;
  hash: string;
}

/**
 * The full Audit Trail for display, newest first, with each invoice event's
 * `entityId` resolved to its human invoice number (ticket #7).
 */
export async function listAuditTrail(): Promise<AuditTrailRow[]> {
  const events = await prisma.auditEvent.findMany({ orderBy: { createdAt: "desc" } });

  const invoiceIds = [
    ...new Set(events.filter((e) => e.entityType === "invoice").map((e) => e.entityId)),
  ];
  const invoices = await prisma.invoice.findMany({
    where: { id: { in: invoiceIds } },
    select: { id: true, invoiceNumber: true },
  });
  const numberById = new Map(invoices.map((i) => [i.id, i.invoiceNumber]));

  return events.map((event) => ({
    id: event.id,
    createdAt: event.createdAt,
    eventType: event.eventType,
    actor: event.actor,
    entityType: event.entityType,
    entityId: event.entityId,
    invoiceNumber: event.entityType === "invoice" ? (numberById.get(event.entityId) ?? null) : null,
    before: event.before,
    after: event.after,
    prevHash: event.prevHash,
    hash: event.hash,
  }));
}
