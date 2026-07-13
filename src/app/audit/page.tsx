import { redirect } from "next/navigation";
import { AP_CLERK_NAV_ITEMS } from "@/components/ap-clerk-nav-items";
import { APPROVER_NAV_ITEMS } from "@/components/approver-nav-items";
import { AppShell, type AppNavItem } from "@/components/app-shell";
import { AUDITOR_NAV_ITEMS } from "@/components/auditor-nav-items";
import { VENDOR_NAV_ITEMS } from "@/components/vendor-nav-items";
import { listAuditTrail } from "@/lib/audit-trail";
import { runChainVerification } from "@/lib/audit-verify";
import { getCurrentViewer } from "@/lib/current-viewer";
import { LOGIN_PATH } from "@/lib/routes";
import type { AppRole } from "@/types/next-auth";
import { AuditTrail } from "./audit-trail";

const NAV_ITEMS_BY_ROLE: Record<AppRole, AppNavItem[]> = {
  vendor: VENDOR_NAV_ITEMS,
  approver: APPROVER_NAV_ITEMS,
  "ap-clerk": AP_CLERK_NAV_ITEMS,
  auditor: AUDITOR_NAV_ITEMS,
};

export default async function AuditTrailPage() {
  const viewer = await getCurrentViewer();
  if (!viewer) {
    redirect(LOGIN_PATH);
  }

  const [trail, verification] = await Promise.all([listAuditTrail(), runChainVerification()]);

  const rows = trail.map((event) => ({
    id: event.id,
    createdAtISO: event.createdAt.toISOString(),
    eventType: event.eventType,
    actor: event.actor,
    entityId: event.entityId,
    invoiceNumber: event.invoiceNumber,
    before: event.before,
    after: event.after,
    prevHash: event.prevHash,
    hash: event.hash,
  }));

  return (
    <AppShell title="Audit Trail" viewer={viewer} navItems={NAV_ITEMS_BY_ROLE[viewer.role]}>
      <AuditTrail rows={rows} initialVerification={verification} />
    </AppShell>
  );
}
