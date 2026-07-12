export interface ApprovalRule {
  level: number;
  maxAmountCents: number | null;
}

/** An Invoice's billed amount, in cents — the figure DOA routing keys off. */
export function invoiceAmountCents(invoice: {
  quantityBilled: number;
  unitPriceBilledCents: number;
}): number {
  return invoice.quantityBilled * invoice.unitPriceBilledCents;
}

/**
 * Returns the lowest DOA Level whose threshold covers `amountCents`. Levels
 * with a higher DOA Level than the required one may also act on it (see
 * CONTEXT.md's DOA Level entry: it "governs an Approver's queue scope"), but
 * this returns the minimum level that's actually required.
 */
export function requiredDoaLevel(amountCents: number, rules: ApprovalRule[]): number {
  const sorted = [...rules].sort((a, b) => a.level - b.level);

  for (const rule of sorted) {
    if (rule.maxAmountCents === null || amountCents <= rule.maxAmountCents) {
      return rule.level;
    }
  }

  throw new Error(`No approval rule covers an amount of ${amountCents} cents`);
}
