"use server";

import { type ChainVerification, runChainVerification } from "@/lib/audit-verify";

/**
 * Re-verify the whole Hash Chain on demand (ticket #7). Read-only — safe for
 * any viewer of the Audit Trail to run; it never writes.
 */
export async function reVerifyChainAction(
  _prev: ChainVerification,
  _formData: FormData,
): Promise<ChainVerification> {
  return runChainVerification();
}
