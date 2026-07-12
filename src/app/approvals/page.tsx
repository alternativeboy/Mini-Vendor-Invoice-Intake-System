import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { AppHeader } from "@/components/app-header";
import { APPROVER_NAV_ITEMS } from "@/components/approver-nav-items";
import { listApproverQueue } from "@/lib/approvals-queue";
import { invoiceAmountCents } from "@/lib/doa-rules";
import { STATUS_LABELS, STATUS_STYLES, formatCents } from "@/lib/invoice-status";
import { VENDOR_HOME_PATH } from "@/lib/routes";
import { approveInvoiceAction, overrideInvoiceAction, rejectInvoiceAction } from "./actions";

export default async function ApprovalsPage() {
  const session = await auth();
  if (session?.user?.role !== "approver" || typeof session.user.doaLevel !== "number") {
    redirect(VENDOR_HOME_PATH);
  }

  const invoices = await listApproverQueue(session.user.doaLevel);

  return (
    <div className="min-h-screen bg-background">
      <AppHeader
        title="Approval Queue"
        userName={session.user.name}
        navItems={APPROVER_NAV_ITEMS}
      />

      <main className="p-4 md:p-8 space-y-6">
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
                  <th className="h-12 px-4 text-left font-medium text-muted-foreground">
                    Vendor
                  </th>
                  <th className="h-12 px-4 text-left font-medium text-muted-foreground">PO #</th>
                  <th className="h-12 px-4 text-left font-medium text-muted-foreground">
                    Amount
                  </th>
                  <th className="h-12 px-4 text-left font-medium text-muted-foreground">
                    Status
                  </th>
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
      </main>
    </div>
  );
}
