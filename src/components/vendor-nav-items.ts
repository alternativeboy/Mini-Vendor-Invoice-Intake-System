import type { AppNavItem } from "./app-shell";

export const VENDOR_NAV_ITEMS: AppNavItem[] = [
  { href: "/invoices", label: "My Invoices", icon: "grid" },
  { href: "/invoices/submit", label: "Submit Invoice", icon: "plus" },
  { href: "/audit", label: "Audit Trail", icon: "audit" },
];
