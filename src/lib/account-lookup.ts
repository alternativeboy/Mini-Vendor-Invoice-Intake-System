import { getApproverByEmail } from "./approvers";
import { getVendorByEmail } from "./vendors";

export type ResolvedAccount =
  | { role: "vendor"; id: string; email: string; name: string }
  | { role: "approver"; id: string; email: string; name: string; doaLevel: number };

/**
 * Vendor is checked first since it's the more common account type. Email
 * uniqueness across both tables is a seed-data convention, not an enforced
 * DB constraint — no caller needs both to match.
 */
export async function resolveAccountByEmail(email: string): Promise<ResolvedAccount | null> {
  const vendor = await getVendorByEmail(email);
  if (vendor) {
    return { role: "vendor", id: vendor.id, email: vendor.email, name: vendor.name };
  }

  const approver = await getApproverByEmail(email);
  if (approver) {
    return {
      role: "approver",
      id: approver.id,
      email: approver.email,
      name: approver.name,
      doaLevel: approver.doaLevel,
    };
  }

  return null;
}
