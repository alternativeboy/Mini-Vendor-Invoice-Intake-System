import { redirect } from "next/navigation";
import { listAuditTrail } from "@/lib/audit-trail";
import { runChainVerification } from "@/lib/audit-verify";
import { getCurrentViewer } from "@/lib/current-viewer";
import { LOGIN_PATH } from "@/lib/routes";
import { AuditTrail } from "./audit-trail";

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

  return <AuditTrail rows={rows} initialVerification={verification} />;
}
