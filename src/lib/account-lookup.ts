import { getApClerkByEmail } from "./ap-clerks";
import { getApproverByEmail } from "./approvers";
import { getAuditorByEmail } from "./auditors";
import { getVendorByEmail } from "./vendors";

export type ResolvedAccount =
  | { role: "vendor"; id: string; email: string; name: string }
  | { role: "approver"; id: string; email: string; name: string; doaLevel: number }
  | { role: "ap-clerk"; id: string; email: string; name: string }
  | { role: "auditor"; id: string; email: string; name: string };

/**
 * Resolves an email to whichever Role table owns it. Each Role is its own
 * table (ADR-0004), so this checks them in turn — Vendor first (the most
 * common), then Approver, then AP Clerk. Email uniqueness across tables is a
 * seed-data convention, not an enforced DB constraint; no caller needs a
 * match in more than one.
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

  const apClerk = await getApClerkByEmail(email);
  if (apClerk) {
    return { role: "ap-clerk", id: apClerk.id, email: apClerk.email, name: apClerk.name };
  }

  const auditor = await getAuditorByEmail(email);
  if (auditor) {
    return { role: "auditor", id: auditor.id, email: auditor.email, name: auditor.name };
  }

  return null;
}
