/**
 * See PROJECT_BRIEF.md's "3-way match tolerance" note and CONTEXT.md's
 * 3-Way Match entry: quantity is checked against the Goods Receipt (what
 * actually arrived), price against the Purchase Order (the agreed price) —
 * the GR here carries no price of its own. 5% mirrors a common real-world AP
 * tolerance band: tight enough to catch meaningful discrepancies, loose
 * enough to absorb rounding/partial-shipment noise.
 */
export const MATCH_TOLERANCE_PERCENT = 5;

export interface MatchInput {
  quantityBilled: number;
  unitPriceBilledCents: number;
  quantityReceived: number;
  unitPriceOrderedCents: number;
}

export interface MatchResult {
  outcome: "matched" | "exception";
  reason: string | null;
}

function percentDifference(billed: number, reference: number): number {
  if (reference === 0) {
    return billed === 0 ? 0 : 100;
  }
  return (Math.abs(billed - reference) / reference) * 100;
}

export function matchInvoice(input: MatchInput): MatchResult {
  const quantityDiffPercent = percentDifference(input.quantityBilled, input.quantityReceived);
  const priceDiffPercent = percentDifference(
    input.unitPriceBilledCents,
    input.unitPriceOrderedCents,
  );

  const reasons: string[] = [];

  if (quantityDiffPercent > MATCH_TOLERANCE_PERCENT) {
    const direction = input.quantityBilled > input.quantityReceived ? "exceeds" : "is below";
    reasons.push(`Qty billed ${direction} GR by ${quantityDiffPercent.toFixed(1)}%`);
  }

  if (priceDiffPercent > MATCH_TOLERANCE_PERCENT) {
    const direction =
      input.unitPriceBilledCents > input.unitPriceOrderedCents ? "exceeds" : "is below";
    reasons.push(`Unit price billed ${direction} PO by ${priceDiffPercent.toFixed(1)}%`);
  }

  if (reasons.length === 0) {
    return { outcome: "matched", reason: null };
  }

  return { outcome: "exception", reason: reasons.join("; ") };
}
