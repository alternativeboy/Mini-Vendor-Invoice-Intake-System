import type { AppRole } from "@/types/next-auth";
import { AP_CLERK_NAV_ITEMS } from "./ap-clerk-nav-items";
import { APPROVER_NAV_ITEMS } from "./approver-nav-items";
import type { AppNavItem } from "./app-shell";
import { AUDITOR_NAV_ITEMS } from "./auditor-nav-items";
import { VENDOR_NAV_ITEMS } from "./vendor-nav-items";

export const NAV_ITEMS_BY_ROLE: Record<AppRole, AppNavItem[]> = {
  vendor: VENDOR_NAV_ITEMS,
  approver: APPROVER_NAV_ITEMS,
  "ap-clerk": AP_CLERK_NAV_ITEMS,
  auditor: AUDITOR_NAV_ITEMS,
};
