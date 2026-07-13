export interface ApprovalRule {
  level: number;
  maxAmountCents: number | null;
}

function byLevelAscending(rules: ApprovalRule[]): ApprovalRule[] {
  return [...rules].sort((a, b) => a.level - b.level);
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
  for (const rule of byLevelAscending(rules)) {
    if (rule.maxAmountCents === null || amountCents <= rule.maxAmountCents) {
      return rule.level;
    }
  }

  throw new Error(`No approval rule covers an amount of ${amountCents} cents`);
}

/**
 * The Approval Chain (ticket #5) for an amount: the ordered DOA Levels that
 * must each sign off, lowest first. Per the brief (<$50K single approval,
 * >$500K two levels) and ADR-0006, only the unbounded top tier requires two
 * sign-offs — the level below it, then it — while every lower tier needs one.
 */
export function requiredApprovalLevels(amountCents: number, rules: ApprovalRule[]): number[] {
  const sorted = byLevelAscending(rules);
  const topLevel = sorted[sorted.length - 1].level;
  const required = requiredDoaLevel(amountCents, rules);

  if (required === topLevel && sorted.length >= 2) {
    return [sorted[sorted.length - 2].level, required];
  }

  return [required];
}

interface ChainInvoice {
  quantityBilled: number;
  unitPriceBilledCents: number;
  approvalsCompleted: number;
}

export interface ChainStep {
  /** The DOA Level whose sign-off the current step needs. */
  level: number;
  /** 1-based position of the current step within the chain. */
  step: number;
  /** Total steps in the chain. */
  total: number;
}

/**
 * Where an `in_approval` Invoice sits in its Approval Chain — the single
 * source of "current step → level" so callers (queue authority, the queue
 * UI's progress hint) don't each re-derive it.
 */
export function currentChainStep(invoice: ChainInvoice, rules: ApprovalRule[]): ChainStep {
  const chain = requiredApprovalLevels(invoiceAmountCents(invoice), rules);
  const index = Math.min(invoice.approvalsCompleted, chain.length - 1);
  return { level: chain[index], step: index + 1, total: chain.length };
}

/**
 * The DOA Level an Approver needs to act on `invoice` right now:
 * - `exception`: the top-tier authority required to Override it (see
 *   CONTEXT.md's Override entry — override authority tracks the amount's
 *   required level, not the chain's first approval step).
 * - `in_approval`: the current Approval Chain step's level.
 */
export function actionableApprovalLevel(
  invoice: ChainInvoice & { status: string },
  rules: ApprovalRule[],
): number {
  if (invoice.status === "exception") {
    return requiredDoaLevel(invoiceAmountCents(invoice), rules);
  }

  return currentChainStep(invoice, rules).level;
}
