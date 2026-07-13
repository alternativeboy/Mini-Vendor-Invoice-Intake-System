import { afterAll, describe, expect, it } from "vitest";
import { computeEventHash } from "../audit-hash";
import { type VerifiableEvent, runChainVerification, verifyAuditChain } from "../audit-verify";
import { prisma } from "../prisma";

let counter = 0;

/** Appends a correctly-hashed event onto a growing chain (mirrors appendAuditEvent). */
function appendValid(chain: VerifiableEvent[], after: unknown): VerifiableEvent {
  const prevHash = chain[chain.length - 1]?.hash ?? null;
  const createdAt = new Date(2026, 0, 1, 0, 0, counter++);
  const fields = {
    eventType: "submitted",
    actor: "vendor:test@example.com",
    entityType: "invoice",
    entityId: `inv_${chain.length}`,
    before: null,
    after,
    createdAt,
  };
  const event: VerifiableEvent = {
    id: `evt_${chain.length}`,
    ...fields,
    prevHash,
    hash: computeEventHash(prevHash, fields),
  };
  chain.push(event);
  return event;
}

function buildValidChain(length: number): VerifiableEvent[] {
  const chain: VerifiableEvent[] = [];
  for (let i = 0; i < length; i++) {
    appendValid(chain, { status: "submitted", n: i });
  }
  return chain;
}

describe("verifyAuditChain", () => {
  it("reports an empty chain as intact with zero events verified", () => {
    expect(verifyAuditChain([])).toEqual({ ok: true, verifiedCount: 0, brokenAt: null });
  });

  it("reports an untampered chain as intact, counting every event", () => {
    const chain = buildValidChain(5);
    expect(verifyAuditChain(chain)).toEqual({ ok: true, verifiedCount: 5, brokenAt: null });
  });

  it("detects a tampered event body (stored hash no longer matches its fields)", () => {
    const chain = buildValidChain(4);
    // Mutate an event's payload without recomputing its hash.
    chain[2] = { ...chain[2], after: { status: "approved", tampered: true } };

    const result = verifyAuditChain(chain);
    expect(result.ok).toBe(false);
    expect(result.verifiedCount).toBe(2);
    expect(result.brokenAt).toEqual({ id: "evt_2", reason: "hash-mismatch" });
  });

  it("detects a broken link (an event's prevHash doesn't match the prior event's hash)", () => {
    const chain = buildValidChain(4);
    chain[3] = { ...chain[3], prevHash: "not-the-previous-hash" };

    const result = verifyAuditChain(chain);
    expect(result.ok).toBe(false);
    expect(result.verifiedCount).toBe(3);
    expect(result.brokenAt).toEqual({ id: "evt_3", reason: "broken-link" });
  });

  it("detects a removed event (the gap breaks the successor's link)", () => {
    const chain = buildValidChain(4);
    chain.splice(1, 1); // drop the second event

    const result = verifyAuditChain(chain);
    expect(result.ok).toBe(false);
    expect(result.brokenAt?.reason).toBe("broken-link");
  });
});

describe("runChainVerification (against the real append-only log)", () => {
  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("reports the persisted Audit Log as intact", async () => {
    const result = await runChainVerification();
    expect(result.ok).toBe(true);
    expect(result.brokenAt).toBeNull();
  });
});
