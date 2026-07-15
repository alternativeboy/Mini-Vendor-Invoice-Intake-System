"use client";

import { usePathname } from "next/navigation";

/**
 * The page title lives in the persistent app layout so the header (and sidebar)
 * stay mounted across navigation while only the content area shows its loading
 * spinner. Titles are keyed by pathname; longest match wins so nested routes
 * like `/invoices/submit` beat their parent.
 */
const TITLES: Record<string, string> = {
  "/invoices": "My Invoices",
  "/invoices/submit": "Submit Invoice",
  "/ap-clerk": "Match Monitor",
  "/approvals": "Approval Queue",
  "/audit": "Audit Trail",
};

function titleForPath(pathname: string): string {
  const match = Object.keys(TITLES)
    .filter((path) => pathname === path || pathname.startsWith(`${path}/`))
    .sort((a, b) => b.length - a.length)[0];
  return match ? TITLES[match] : "Meridian AP";
}

export function HeaderTitle() {
  const pathname = usePathname();
  return <h1 className="font-display text-2xl font-semibold">{titleForPath(pathname)}</h1>;
}
