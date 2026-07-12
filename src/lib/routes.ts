import type { AppRole } from "@/types/next-auth";

export const LOGIN_PATH = "/login";
export const VENDOR_HOME_PATH = "/invoices";
export const APPROVER_HOME_PATH = "/approvals";

export function homePathForRole(role?: AppRole): string {
  return role === "approver" ? APPROVER_HOME_PATH : VENDOR_HOME_PATH;
}
