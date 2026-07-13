import { describe, expect, it } from "vitest";
import {
  actionableApprovalLevel,
  requiredApprovalLevels,
  requiredDoaLevel,
} from "../doa-rules";

const rules = [
  { level: 1, maxAmountCents: 5_000_000 }, // $50,000
  { level: 2, maxAmountCents: 50_000_000 }, // $500,000
  { level: 3, maxAmountCents: null }, // unbounded
];

// Amount helpers: quantityBilled * unitPriceBilledCents.
const LOW = { quantityBilled: 1, unitPriceBilledCents: 1_000_000 }; // $10,000 -> L1
const MID = { quantityBilled: 1, unitPriceBilledCents: 20_000_000 }; // $200,000 -> L2
const TOP = { quantityBilled: 1, unitPriceBilledCents: 65_000_000 }; // $650,000 -> L3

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

describe("requiredApprovalLevels", () => {
  it("needs a single sign-off for the lowest tier", () => {
    expect(requiredApprovalLevels(10_000_00, rules)).toEqual([1]);
  });

  it("needs a single sign-off for the mid tier (only the top tier co-signs)", () => {
    expect(requiredApprovalLevels(20_000_000, rules)).toEqual([2]);
  });

  it("needs two sequential sign-offs for the unbounded top tier (level below, then top)", () => {
    expect(requiredApprovalLevels(65_000_000, rules)).toEqual([2, 3]);
  });

  it("is unaffected by the input rules' order", () => {
    const shuffled = [rules[2], rules[0], rules[1]];
    expect(requiredApprovalLevels(65_000_000, shuffled)).toEqual([2, 3]);
  });

  it("falls back to a single level when only one tier is configured", () => {
    expect(requiredApprovalLevels(999, [{ level: 1, maxAmountCents: null }])).toEqual([1]);
  });
});

describe("actionableApprovalLevel", () => {
  it("uses the top-tier authority to Override an Exception, not the chain's first step", () => {
    // A >$500K exception can only be Overridden by a top-level (CFO) approver,
    // even though the chain's first approval step is level 2.
    expect(actionableApprovalLevel({ ...TOP, status: "exception", approvalsCompleted: 0 }, rules)).toBe(3);
  });

  it("uses the current chain step for an in_approval Invoice", () => {
    expect(
      actionableApprovalLevel({ ...TOP, status: "in_approval", approvalsCompleted: 0 }, rules),
    ).toBe(2);
    expect(
      actionableApprovalLevel({ ...TOP, status: "in_approval", approvalsCompleted: 1 }, rules),
    ).toBe(3);
  });

  it("returns the single required level for a low/mid tier in_approval Invoice", () => {
    expect(
      actionableApprovalLevel({ ...LOW, status: "in_approval", approvalsCompleted: 0 }, rules),
    ).toBe(1);
    expect(
      actionableApprovalLevel({ ...MID, status: "in_approval", approvalsCompleted: 0 }, rules),
    ).toBe(2);
  });
});
