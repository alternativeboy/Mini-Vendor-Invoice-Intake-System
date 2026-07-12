import type { Prisma } from "@prisma/client";
import { computeEventHash } from "./audit-hash";
import { prisma } from "./prisma";

export interface RecordAuditEventInput {
  eventType: string;
  actor: string;
  entityType: string;
  entityId: string;
  before?: unknown;
  after?: unknown;
}

type TransactionClient = Prisma.TransactionClient;

const MAX_SERIALIZABLE_ATTEMPTS = 5;

/**
 * Runs `fn` inside a Serializable transaction, retrying on conflict. Shared
 * by recordAuditEvent (standalone) and any caller that needs to append an
 * Audit Event atomically alongside its own writes (e.g. invoice submission)
 * — both need the same retry behavior, so it isn't duplicated per call site.
 */
export async function withSerializableRetry<T>(
  fn: (tx: TransactionClient) => Promise<T>,
): Promise<T> {
  for (let attempt = 1; attempt <= MAX_SERIALIZABLE_ATTEMPTS; attempt++) {
    try {
      return await prisma.$transaction(fn, { isolationLevel: "Serializable" });
    } catch (error) {
      const isSerializationFailure =
        error instanceof Error && "code" in error && error.code === "P2034";
      if (!isSerializationFailure || attempt === MAX_SERIALIZABLE_ATTEMPTS) {
        throw error;
      }
    }
  }

  throw new Error("withSerializableRetry: exhausted retry attempts");
}

/**
 * Appends one link to the Hash Chain (see CONTEXT.md) using the given
 * transaction client — no transaction/retry management of its own, so a
 * caller that needs the append atomic with other writes (e.g. creating the
 * Invoice row this event describes) can pass its own `tx` and get one
 * all-or-nothing unit instead of two independent writes.
 *
 * `id` is a secondary sort key on the tip lookup: `createdAt` alone has only
 * millisecond precision, so two events created in the same millisecond would
 * otherwise have no deterministic "previous" event to chain off.
 */
export async function appendAuditEvent(tx: TransactionClient, input: RecordAuditEventInput) {
  const tip = await tx.auditEvent.findFirst({
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
  });

  const createdAt = new Date();
  const before = (input.before ?? null) as Prisma.InputJsonValue;
  const after = (input.after ?? null) as Prisma.InputJsonValue;

  const hash = computeEventHash(tip?.hash ?? null, {
    eventType: input.eventType,
    actor: input.actor,
    entityType: input.entityType,
    entityId: input.entityId,
    before,
    after,
    createdAt,
  });

  return tx.auditEvent.create({
    data: {
      eventType: input.eventType,
      actor: input.actor,
      entityType: input.entityType,
      entityId: input.entityId,
      before,
      after,
      prevHash: tip?.hash ?? null,
      hash,
      createdAt,
    },
  });
}

/** Appends a single Audit Event in its own Serializable transaction. */
export function recordAuditEvent(input: RecordAuditEventInput) {
  return withSerializableRetry((tx) => appendAuditEvent(tx, input));
}
