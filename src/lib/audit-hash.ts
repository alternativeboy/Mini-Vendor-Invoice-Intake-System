import { createHash } from "node:crypto";

export interface AuditEventPayload {
  eventType: string;
  actor: string;
  entityType: string;
  entityId: string;
  before: unknown;
  after: unknown;
  createdAt: Date;
}

/**
 * Postgres jsonb does not preserve object key order (e.g. `{status, reason}`
 * round-trips as `{reason, status}`), so hashing must not depend on it —
 * otherwise recomputing a hash from a value just read out of the DB would
 * never match the hash computed at write time. Deep-sorts object keys;
 * array order is left alone since it's semantically meaningful.
 *
 * A Date can only ever appear as a live object at write time — jsonb has no
 * date type, so reading a payload back out of the DB always yields a string.
 * Canonicalizing Date to its ISO string keeps both forms of "the same value"
 * hashing identically; without this, `Object.keys(new Date())` is `[]` and a
 * Date would silently canonicalize to `{}`.
 */
function canonicalize(value: unknown): unknown {
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (Array.isArray(value)) {
    return value.map(canonicalize);
  }
  if (value !== null && typeof value === "object") {
    const sortedKeys = Object.keys(value as Record<string, unknown>).sort();
    const result: Record<string, unknown> = {};
    for (const key of sortedKeys) {
      result[key] = canonicalize((value as Record<string, unknown>)[key]);
    }
    return result;
  }
  return value;
}

/**
 * Hash Chain link function (see CONTEXT.md): each Audit Event's hash is a
 * function of the previous event's hash plus this event's own data, so any
 * retroactive edit to an earlier event changes every hash after it.
 */
export function computeEventHash(prevHash: string | null, payload: AuditEventPayload): string {
  const canonical = JSON.stringify(
    canonicalize({
      prevHash,
      eventType: payload.eventType,
      actor: payload.actor,
      entityType: payload.entityType,
      entityId: payload.entityId,
      before: payload.before ?? null,
      after: payload.after ?? null,
      createdAt: payload.createdAt.toISOString(),
    }),
  );

  return createHash("sha256").update(canonical).digest("hex");
}
