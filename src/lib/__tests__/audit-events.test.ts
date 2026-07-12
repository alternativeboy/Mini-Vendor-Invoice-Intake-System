import { describe, expect, it } from "vitest";
import { computeEventHash } from "../audit-hash";
import { prisma } from "../prisma";
import { recordAuditEvent } from "../audit-events";

// audit_events is append-only (DB-enforced) — tests intentionally never
// delete the rows they create. Each run uses a fresh entityId so repeated
// local runs don't collide.
const entityId = `test-invoice-${Date.now()}-${Math.random().toString(36).slice(2)}`;

describe("recordAuditEvent", () => {
  it("chains a second event's prevHash to the first event's hash", async () => {
    const first = await recordAuditEvent({
      eventType: "submitted",
      actor: "vendor:test@example.com",
      entityType: "invoice",
      entityId,
      before: null,
      after: { status: "submitted" },
    });

    const second = await recordAuditEvent({
      eventType: "matched",
      actor: "system:3-way-match",
      entityType: "invoice",
      entityId,
      before: { status: "submitted" },
      after: { status: "matched" },
    });

    expect(second.prevHash).toBe(first.hash);
    expect(second.hash).not.toBe(first.hash);
  });

  it("stores a hash that recomputes correctly from the stored fields", async () => {
    const event = await recordAuditEvent({
      eventType: "exception",
      actor: "system:3-way-match",
      entityType: "invoice",
      entityId,
      before: { status: "matched" },
      after: { status: "exception", reason: "test mismatch" },
    });

    const recomputed = computeEventHash(event.prevHash, {
      eventType: event.eventType,
      actor: event.actor,
      entityType: event.entityType,
      entityId: event.entityId,
      before: event.before,
      after: event.after,
      createdAt: event.createdAt,
    });

    expect(recomputed).toBe(event.hash);
  });

  it("rejects a raw UPDATE against audit_events at the DB level", async () => {
    const event = await recordAuditEvent({
      eventType: "submitted",
      actor: "vendor:test@example.com",
      entityType: "invoice",
      entityId: `${entityId}-update-guard`,
      before: null,
      after: { status: "submitted" },
    });

    await expect(
      prisma.$executeRawUnsafe(`UPDATE audit_events SET actor = 'hacker' WHERE id = $1`, event.id),
    ).rejects.toThrow(/append-only/i);
  });

  it("rejects a raw DELETE against audit_events at the DB level", async () => {
    const event = await recordAuditEvent({
      eventType: "submitted",
      actor: "vendor:test@example.com",
      entityType: "invoice",
      entityId: `${entityId}-delete-guard`,
      before: null,
      after: { status: "submitted" },
    });

    await expect(
      prisma.$executeRawUnsafe(`DELETE FROM audit_events WHERE id = $1`, event.id),
    ).rejects.toThrow(/append-only/i);
  });
});
