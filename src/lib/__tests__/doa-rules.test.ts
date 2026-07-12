import { describe, expect, it } from "vitest";
import { requiredDoaLevel } from "../doa-rules";

const rules = [
  { level: 1, maxAmountCents: 5_000_000 }, // $50,000
  { level: 2, maxAmountCents: 50_000_000 }, // $500,000
  { level: 3, maxAmountCents: null }, // unbounded
];

describe("requiredDoaLevel", () => {
  it("routes an amount well within the lowest tier to level 1", () => {
    expect(requiredDoaLevel(1_245_000, rules)).toBe(1);
  });

  it("routes an amount exactly at the level 1 boundary to level 1 (inclusive)", () => {
    expect(requiredDoaLevel(5_000_000, rules)).toBe(1);
  });

  it("routes an amount just above the level 1 boundary to level 2", () => {
    expect(requiredDoaLevel(5_000_001, rules)).toBe(2);
  });

  it("routes an amount exactly at the level 2 boundary to level 2 (inclusive)", () => {
    expect(requiredDoaLevel(50_000_000, rules)).toBe(2);
  });

  it("routes an amount above every bounded tier to the unbounded top level", () => {
    expect(requiredDoaLevel(500_000_000, rules)).toBe(3);
  });

  it("works regardless of the input rules' order", () => {
    const shuffled = [rules[2], rules[0], rules[1]];
    expect(requiredDoaLevel(1_245_000, shuffled)).toBe(1);
  });

  it("throws if no rule covers the amount (no unbounded top tier configured)", () => {
    const noTopTier = [rules[0], rules[1]];
    expect(() => requiredDoaLevel(500_000_000, noTopTier)).toThrow();
  });
});
