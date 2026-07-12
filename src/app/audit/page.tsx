import { auth } from "@/auth";
import { AppHeader } from "@/components/app-header";
import { APPROVER_NAV_ITEMS } from "@/components/approver-nav-items";
import { VENDOR_NAV_ITEMS } from "@/components/vendor-nav-items";
import { listAuditEvents } from "@/lib/audit-trail";

export default async function AuditTrailPage() {
  const [session, events] = await Promise.all([auth(), listAuditEvents()]);
  const navItems = session?.user?.role === "approver" ? APPROVER_NAV_ITEMS : VENDOR_NAV_ITEMS;

  return (
    <div className="min-h-screen bg-background">
      <AppHeader title="Audit Trail" userName={session?.user?.name} navItems={navItems} />

      <main className="p-4 md:p-8 space-y-6">
        <div className="rounded-lg border border-border bg-card text-card-foreground shadow-sm">
          <div className="p-6 pb-4">
            <h2 className="text-base font-semibold">Events</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Append-only. No record can be updated or deleted at the database level.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-y border-border bg-muted/50">
                  <th className="h-12 px-6 text-left font-medium text-muted-foreground">
                    Timestamp
                  </th>
                  <th className="h-12 px-4 text-left font-medium text-muted-foreground">Event</th>
                  <th className="h-12 px-4 text-left font-medium text-muted-foreground">Actor</th>
                  <th className="h-12 px-6 text-left font-medium text-muted-foreground">Hash</th>
                </tr>
              </thead>
              <tbody>
                {events.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-10 text-center text-sm text-muted-foreground">
                      No events recorded yet.
                    </td>
                  </tr>
                ) : (
                  events.map((event) => (
                    <tr
                      key={event.id}
                      className="border-b border-border last:border-0 hover:bg-muted/50 transition-colors"
                    >
                      <td className="px-6 py-4 text-muted-foreground whitespace-nowrap">
                        {event.createdAt.toLocaleString(undefined, {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                          second: "2-digit",
                        })}
                      </td>
                      <td className="px-4 py-4">
                        <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold bg-secondary text-secondary-foreground">
                          {event.eventType}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-muted-foreground">{event.actor}</td>
                      <td className="px-6 py-4 font-mono text-xs text-muted-foreground">
                        {event.hash.slice(0, 12)}…
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
