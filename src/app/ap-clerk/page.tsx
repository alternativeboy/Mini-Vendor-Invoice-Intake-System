import { redirect } from "next/navigation";
import { AP_CLERK_NAV_ITEMS } from "@/components/ap-clerk-nav-items";
import { AppShell } from "@/components/app-shell";
import { StatCard } from "@/components/stat-card";
import { listApprovalRules } from "@/lib/approval-rules";
import { getCurrentViewer } from "@/lib/current-viewer";
import { invoiceAmountCents } from "@/lib/doa-rules";
import { bandName, listApClerkMonitor } from "@/lib/escalation";
import { STATUS_LABELS, STATUS_STYLES, formatCents } from "@/lib/invoice-status";
import { LOGIN_PATH, homePathForRole } from "@/lib/routes";
import { escalateInvoiceAction } from "./actions";

export default async function ApClerkPage() {
  const viewer = await getCurrentViewer();
  if (!viewer) {
    redirect(LOGIN_PATH);
  }
  if (viewer.role !== "ap-clerk") {
    redirect(homePathForRole(viewer.role));
  }

  const [invoices, rules] = await Promise.all([listApClerkMonitor(), listApprovalRules()]);

  // Disjoint tiles: an open exception is one not yet escalated; an escalated
  // one is still an exception (Escalation never changes status), so the two
  // partition the current exceptions without overlapping `approved`.
  const openExceptions = invoices.filter(
    (i) => i.status === "exception" && i.escalatedAt === null,
  ).length;
  const escalated = invoices.filter(
    (i) => i.status === "exception" && i.escalatedAt !== null,
  ).length;
  const approved = invoices.filter((i) => i.status === "approved").length;

  const bandNameFor = (invoice: (typeof invoices)[number]) =>
    bandName(invoiceAmountCents(invoice), rules);

  return (
    <AppShell title="Match Monitor" viewer={viewer} navItems={AP_CLERK_NAV_ITEMS}>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Invoices" value={invoices.length} color="blue" />
        <StatCard label="Open exceptions" value={openExceptions} color="red" />
        <StatCard label="Escalated" value={escalated} color="yellow" />
        <StatCard label="Approved" value={approved} color="green" />
      </div>

      <p className="text-sm text-muted-foreground">
        3-way match results across every DOA band. Escalate an exception to route it to the
        responsible approver — this never clears the exception or changes its status.
      </p>

      <div className="rounded-lg border border-border bg-card text-card-foreground shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-y border-border bg-muted/50">
                <th className="h-12 px-6 text-left font-medium text-muted-foreground">
                  Invoice #
                </th>
                <th className="h-12 px-4 text-left font-medium text-muted-foreground">Vendor</th>
                <th className="h-12 px-4 text-left font-medium text-muted-foreground">Amount</th>
                <th className="h-12 px-4 text-left font-medium text-muted-foreground">DOA band</th>
                <th className="h-12 px-4 text-left font-medium text-muted-foreground">Status</th>
                <th className="h-12 px-6 text-right font-medium text-muted-foreground">Action</th>
              </tr>
            </thead>
            <tbody>
              {invoices.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-sm text-muted-foreground">
                    No invoices yet.
                  </td>
                </tr>
              ) : (
                invoices.map((invoice) => (
                  <tr
                    key={invoice.id}
                    className="border-b border-border last:border-0 hover:bg-muted/50 transition-colors"
                  >
                    <td className="px-6 py-4 font-medium">{invoice.invoiceNumber}</td>
                    <td className="px-4 py-4 text-muted-foreground">{invoice.vendor.name}</td>
                    <td className="px-4 py-4">{formatCents(invoiceAmountCents(invoice))}</td>
                    <td className="px-4 py-4 text-muted-foreground">{bandNameFor(invoice)}</td>
                    <td className="px-4 py-4">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLES[invoice.status]}`}
                      >
                        {STATUS_LABELS[invoice.status]}
                      </span>
                      {invoice.status === "exception" && invoice.exceptionReason && (
                        <p className="mt-1 text-xs text-muted-foreground">
                          {invoice.exceptionReason}
                        </p>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex justify-end">
                        {invoice.status !== "exception" ? (
                          <span className="text-xs text-muted-foreground">—</span>
                        ) : invoice.escalatedAt ? (
                          <span className="text-xs text-muted-foreground">
                            Escalated → {bandNameFor(invoice)}
                          </span>
                        ) : (
                          <form action={escalateInvoiceAction.bind(null, invoice.id)}>
                            <button
                              type="submit"
                              className="inline-flex items-center justify-center rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
                            >
                              Escalate
                            </button>
                          </form>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
