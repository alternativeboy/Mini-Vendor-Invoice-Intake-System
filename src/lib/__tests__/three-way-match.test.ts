import { describe, expect, it } from "vitest";
import { MATCH_TOLERANCE_PERCENT, matchInvoice } from "../three-way-match";

describe("matchInvoice", () => {
  it("matches when quantity and price billed equal what was received/ordered", () => {
    const result = matchInvoice({
      quantityBilled: 500,
      unitPriceBilledCents: 2490,
      quantityReceived: 500,
      unitPriceOrderedCents: 2490,
    });

    expect(result).toEqual({ outcome: "matched", reason: null });
  });

  it("matches when differences are within tolerance", () => {
    // 500 vs 480 received is a 4.17% difference, under the 5% tolerance.
    const result = matchInvoice({
      quantityBilled: 500,
      unitPriceBilledCents: 2490,
      quantityReceived: 480,
      unitPriceOrderedCents: 2490,
    });

    expect(result).toEqual({ outcome: "matched", reason: null });
  });

  it("is an exception when the quantity difference exceeds tolerance, citing the GR", () => {
    // 300 vs 260 received is a 15.4% difference.
    const result = matchInvoice({
      quantityBilled: 300,
      unitPriceBilledCents: 1200,
      quantityReceived: 260,
      unitPriceOrderedCents: 1200,
    });

    expect(result.outcome).toBe("exception");
    expect(result.reason).toBe("Qty billed exceeds GR by 15.4%");
  });

  it("is an exception when the price difference exceeds tolerance, citing the PO", () => {
    // 30.00 vs 24.90 ordered is a 20.5% difference.
    const result = matchInvoice({
      quantityBilled: 500,
      unitPriceBilledCents: 3000,
      quantityReceived: 500,
      unitPriceOrderedCents: 2490,
    });

    expect(result.outcome).toBe("exception");
    expect(result.reason).toBe("Unit price billed exceeds PO by 20.5%");
  });

  it("combines both reasons when quantity and price are both out of tolerance", () => {
    const result = matchInvoice({
      quantityBilled: 300,
      unitPriceBilledCents: 3000,
      quantityReceived: 260,
      unitPriceOrderedCents: 2490,
    });

    expect(result.outcome).toBe("exception");
    expect(result.reason).toBe(
      "Qty billed exceeds GR by 15.4%; Unit price billed exceeds PO by 20.5%",
    );
  });

  it("reports an under-delivery/under-billing direction, not just 'exceeds'", () => {
    // 200 vs 260 received is a 23.1% shortfall.
    const result = matchInvoice({
      quantityBilled: 200,
      unitPriceBilledCents: 1200,
      quantityReceived: 260,
      unitPriceOrderedCents: 1200,
    });

    expect(result.outcome).toBe("exception");
    expect(result.reason).toBe("Qty billed is below GR by 23.1%");
  });

  it("is exactly at the boundary tolerance percent and still matches (not exceeds)", () => {
    const result = matchInvoice({
      quantityBilled: 105,
      unitPriceBilledCents: 1000,
      quantityReceived: 100,
      unitPriceOrderedCents: 1000,
    });

    expect(result).toEqual({ outcome: "matched", reason: null });
  });

  it("treats a missing goods receipt (quantityReceived 0) as a full exception when billed > 0", () => {
    const result = matchInvoice({
      quantityBilled: 50,
      unitPriceBilledCents: 1000,
      quantityReceived: 0,
      unitPriceOrderedCents: 1000,
    });

    expect(result.outcome).toBe("exception");
    expect(result.reason).toContain("Qty billed exceeds GR by 100.0%");
  });

  it("exposes the configured tolerance as a named constant", () => {
    expect(MATCH_TOLERANCE_PERCENT).toBe(5);
  });
});
