import { computeEventHash } from "./audit-hash";
import { prisma } from "./prisma";

/** The Audit Event fields the Hash Chain is computed from, plus its stored hash/link. */
export interface VerifiableEvent {
  id: string;
  eventType: string;
  actor: string;
  entityType: string;
  entityId: string;
  before: unknown;
  after: unknown;
  createdAt: Date;
  prevHash: string | null;
  hash: string;
}

export interface ChainVerification {
  ok: boolean;
  /** How many events verified before the walk stopped (all of them, when ok). */
  verifiedCount: number;
  /** The first event that failed, or null when the whole chain is intact. */
  brokenAt: { id: string; reason: "hash-mismatch" | "broken-link" } | null;
}

/**
 * Walks the Hash Chain (see CONTEXT.md) in order and confirms it hasn't been
 * tampered with: each event must link to the previous event's hash
 * (`broken-link` otherwise — catches removals/reorders/relinking), and each
 * event's stored hash must still equal a fresh recomputation from its own
 * fields (`hash-mismatch` otherwise — catches an edited body). Pure over the
 * ordered events so it's testable without a database.
 */
export function verifyAuditChain(events: VerifiableEvent[]): ChainVerification {
  let expectedPrevHash: string | null = null;
  let verifiedCount = 0;

  for (const event of events) {
    if (event.prevHash !== expectedPrevHash) {
      return { ok: false, verifiedCount, brokenAt: { id: event.id, reason: "broken-link" } };
    }

    const recomputed = computeEventHash(event.prevHash, {
      eventType: event.eventType,
      actor: event.actor,
      entityType: event.entityType,
      entityId: event.entityId,
      before: event.before,
      after: event.after,
      createdAt: event.createdAt,
    });
    if (recomputed !== event.hash) {
      return { ok: false, verifiedCount, brokenAt: { id: event.id, reason: "hash-mismatch" } };
    }

    expectedPrevHash = event.hash;
    verifiedCount += 1;
  }

  return { ok: true, verifiedCount, brokenAt: null };
}

/**
 * Verifies the whole persisted Audit Log. Reads events in append order —
 * `(createdAt asc, id asc)`, the exact reverse of appendAuditEvent's tip
 * lookup — so the linear walk follows the chain as it was actually built.
 */
export async function runChainVerification(): Promise<ChainVerification> {
  const events = await prisma.auditEvent.findMany({
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    select: {
      id: true,
      eventType: true,
      actor: true,
      entityType: true,
      entityId: true,
      before: true,
      after: true,
      createdAt: true,
      prevHash: true,
      hash: true,
    },
  });

  return verifyAuditChain(events);
}
