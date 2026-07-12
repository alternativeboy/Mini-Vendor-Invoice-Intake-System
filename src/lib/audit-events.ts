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

/**
 * Appends one link to the Hash Chain (see CONTEXT.md). Runs at Serializable
 * isolation and retries on conflict, since two concurrent submissions racing
 * to read the same "tip" event would otherwise both try to chain off it.
 */
export async function recordAuditEvent(input: RecordAuditEventInput) {
  const MAX_ATTEMPTS = 5;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      return await prisma.$transaction(
        async (tx) => {
          const tip = await tx.auditEvent.findFirst({
            orderBy: { createdAt: "desc" },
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
        },
        { isolationLevel: "Serializable" },
      );
    } catch (error) {
      const isSerializationFailure =
        error instanceof Error && "code" in error && error.code === "P2034";
      if (!isSerializationFailure || attempt === MAX_ATTEMPTS) {
        throw error;
      }
    }
  }

  throw new Error("recordAuditEvent: exhausted retry attempts");
}
