import { describe, expect, it } from "vitest";
import { computeEventHash } from "../audit-hash";

const basePayload = {
  eventType: "submitted",
  actor: "vendor:maria.santos@example.com",
  entityType: "invoice",
  entityId: "inv_1",
  before: null,
  after: { status: "submitted" },
  createdAt: new Date("2026-07-12T00:00:00.000Z"),
};

describe("computeEventHash", () => {
  it("is deterministic for the same prevHash and payload", () => {
    const a = computeEventHash(null, basePayload);
    const b = computeEventHash(null, basePayload);
    expect(a).toBe(b);
  });

  it("changes when prevHash changes, holding payload fixed", () => {
    const withoutPrev = computeEventHash(null, basePayload);
    const withPrev = computeEventHash("some-prior-hash", basePayload);
    expect(withoutPrev).not.toBe(withPrev);
  });

  it("changes when any payload field changes", () => {
    const original = computeEventHash(null, basePayload);
    const changedAfter = computeEventHash(null, {
      ...basePayload,
      after: { status: "matched" },
    });
    expect(original).not.toBe(changedAfter);
  });

  it("changes when createdAt changes, holding everything else fixed", () => {
    const original = computeEventHash(null, basePayload);
    const laterEvent = computeEventHash(null, {
      ...basePayload,
      createdAt: new Date("2026-07-12T00:00:01.000Z"),
    });
    expect(original).not.toBe(laterEvent);
  });

  it("produces a hex-encoded sha256 digest", () => {
    const hash = computeEventHash(null, basePayload);
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
  });
});
