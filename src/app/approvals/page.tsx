import { redirect } from "next/navigation";
import { APPROVER_NAV_ITEMS } from "@/components/approver-nav-items";
import { AppShell } from "@/components/app-shell";
import { StatCard } from "@/components/stat-card";
import { listApprovalRules } from "@/lib/approval-rules";
import { listApproverQueue } from "@/lib/approvals-queue";
import { getCurrentViewer } from "@/lib/current-viewer";
import { currentChainStep, invoiceAmountCents } from "@/lib/doa-rules";
import { STATUS_LABELS, STATUS_STYLES, formatCents } from "@/lib/invoice-status";
import { LOGIN_PATH, homePathForRole } from "@/lib/routes";
import { approveInvoiceAction, overrideInvoiceAction, rejectInvoiceAction } from "./actions";

export default async function ApprovalsPage() {
  const viewer = await getCurrentViewer();
  if (!viewer) {
    redirect(LOGIN_PATH);
  }
  if (viewer.role !== "approver") {
    redirect(homePathForRole(viewer.role));
  }

  const [invoices, rules] = await Promise.all([
    listApproverQueue(viewer.doaLevel),
    listApprovalRules(),
  ]);
  const awaitingApproval = invoices.filter((i) => i.status === "in_approval").length;
  const exceptionsToReview = invoices.filter((i) => i.status === "exception").length;

  // A one-line "step N of M" hint for Invoices whose amount needs a
  // multi-level chain (ticket #5) — single-level Invoices show nothing.
  function chainProgress(invoice: (typeof invoices)[number]): string | null {
    if (invoice.status !== "in_approval") return null;
    const { level, step, total } = currentChainStep(invoice, rules);
    if (total < 2) return null;
    return `Level ${level} · step ${step} of ${total}`;
  }

  return (
    <AppShell title="Approval Queue" viewer={viewer} navItems={APPROVER_NAV_ITEMS}>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Awaiting my approval" value={awaitingApproval} color="blue" />
        <StatCard label="Exceptions to review" value={exceptionsToReview} color="red" />
        <StatCard label="In your queue" value={invoices.length} color="yellow" />
        <StatCard label="Your DOA level" value={`L${viewer.doaLevel}`} color="green" />
      </div>

      <p className="text-sm text-muted-foreground">
        Invoices at or below your DOA level awaiting a decision.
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
                <th className="h-12 px-4 text-left font-medium text-muted-foreground">PO #</th>
                <th className="h-12 px-4 text-left font-medium text-muted-foreground">Amount</th>
                <th className="h-12 px-4 text-left font-medium text-muted-foreground">Status</th>
                <th className="h-12 px-6 text-right font-medium text-muted-foreground">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {invoices.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-sm text-muted-foreground">
                    Nothing waiting in your queue.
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
                    <td className="px-4 py-4 text-muted-foreground">
                      {invoice.purchaseOrder.poNumber}
                    </td>
                    <td className="px-4 py-4">{formatCents(invoiceAmountCents(invoice))}</td>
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
                      {chainProgress(invoice) && (
                        <p className="mt-1 text-xs text-muted-foreground">
                          {chainProgress(invoice)}
                        </p>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex justify-end gap-2">
                        {invoice.status === "exception" ? (
                          <form action={overrideInvoiceAction.bind(null, invoice.id)}>
                            <button
                              type="submit"
                              className="inline-flex items-center justify-center rounded-md border border-input bg-background px-3 py-1.5 text-xs font-medium hover:bg-accent transition-colors"
                            >
                              Override
                            </button>
                          </form>
                        ) : (
                          <>
                            <form action={approveInvoiceAction.bind(null, invoice.id)}>
                              <button
                                type="submit"
                                className="inline-flex items-center justify-center rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
                              >
                                Approve
                              </button>
                            </form>
                            <form action={rejectInvoiceAction.bind(null, invoice.id)}>
                              <button
                                type="submit"
                                className="inline-flex items-center justify-center rounded-md border border-input bg-background px-3 py-1.5 text-xs font-medium text-destructive hover:bg-accent transition-colors"
                              >
                                Reject
                              </button>
                            </form>
                          </>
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
