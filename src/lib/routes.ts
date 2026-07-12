import type { AppRole } from "@/types/next-auth";

export const LOGIN_PATH = "/login";
export const VENDOR_HOME_PATH = "/invoices";
export const APPROVER_HOME_PATH = "/approvals";
export const AP_CLERK_HOME_PATH = "/ap-clerk";
export const AUDIT_PATH = "/audit";

const HOME_PATHS: Record<AppRole, string> = {
  vendor: VENDOR_HOME_PATH,
  approver: APPROVER_HOME_PATH,
  "ap-clerk": AP_CLERK_HOME_PATH,
  auditor: AUDIT_PATH,
};

export function homePathForRole(role?: AppRole): string {
  return role ? HOME_PATHS[role] : VENDOR_HOME_PATH;
}

/**
 * Paths exclusive to one role's own workspace. Auditor has no entry here —
 * its home, AUDIT_PATH, has always been open to every authenticated role
 * (an Auditor-only Audit Trail is ticket #7's job, not this feature's).
 */
const EXCLUSIVE_HOME_PATHS: Partial<Record<AppRole, string>> = {
  vendor: VENDOR_HOME_PATH,
  approver: APPROVER_HOME_PATH,
  "ap-clerk": AP_CLERK_HOME_PATH,
};

function isUnderPath(pathname: string, ownerPath: string): boolean {
  return pathname === ownerPath || pathname.startsWith(`${ownerPath}/`);
}

export function isPathBlockedForRole(role: AppRole, pathname: string): boolean {
  return Object.entries(EXCLUSIVE_HOME_PATHS).some(
    ([ownerRole, ownerPath]) => ownerRole !== role && isUnderPath(pathname, ownerPath),
  );
}
