import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { StatCard } from "@/components/stat-card";
import { VENDOR_NAV_ITEMS } from "@/components/vendor-nav-items";
import { getCurrentViewer } from "@/lib/current-viewer";
import { invoiceAmountCents } from "@/lib/doa-rules";
import { listVendorInvoices } from "@/lib/invoices";
import { STATUS_LABELS, STATUS_STYLES, formatCents } from "@/lib/invoice-status";
import { LOGIN_PATH, homePathForRole } from "@/lib/routes";

export default async function InvoicesPage() {
  const viewer = await getCurrentViewer();
  if (!viewer) {
    redirect(LOGIN_PATH);
  }
  if (viewer.role !== "vendor") {
    redirect(homePathForRole(viewer.role));
  }

  const invoices = await listVendorInvoices(viewer.vendorId);
  const inApprovalCount = invoices.filter((i) => i.status === "in_approval").length;
  const exceptionCount = invoices.filter((i) => i.status === "exception").length;
  const approvedCount = invoices.filter((i) => i.status === "approved").length;

  return (
    <AppShell title="My Invoices" viewer={viewer} navItems={VENDOR_NAV_ITEMS}>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Total invoices" value={invoices.length} color="blue" />
        <StatCard label="In approval" value={inApprovalCount} color="yellow" />
        <StatCard label="Exceptions" value={exceptionCount} color="red" />
        <StatCard label="Approved" value={approvedCount} color="green" />
      </div>

      {invoices.length === 0 ? (
        <div className="rounded-lg border border-border bg-card p-10 text-center">
          <p className="text-sm text-muted-foreground">
            No invoices yet. Once you submit one, it will show up here.
          </p>
          <Link
            href="/invoices/submit"
            className="inline-flex items-center justify-center mt-4 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow hover:bg-primary/90 transition-colors"
          >
            Submit invoice
          </Link>
        </div>
      ) : (
        <div className="rounded-lg border border-border bg-card text-card-foreground shadow-sm">
          <div className="flex items-center justify-between p-6 pb-4">
            <h2 className="text-base font-semibold">Invoices</h2>
            <Link
              href="/invoices/submit"
              className="inline-flex items-center justify-center gap-1.5 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow hover:bg-primary/90 transition-colors"
            >
              Submit invoice
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-y border-border bg-muted/50">
                  <th className="h-12 px-6 text-left font-medium text-muted-foreground">
                    Invoice #
                  </th>
                  <th className="h-12 px-4 text-left font-medium text-muted-foreground">PO #</th>
                  <th className="h-12 px-4 text-left font-medium text-muted-foreground">Amount</th>
                  <th className="h-12 px-4 text-left font-medium text-muted-foreground">
                    Submitted
                  </th>
                  <th className="h-12 px-4 text-left font-medium text-muted-foreground">Status</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((invoice) => (
                  <tr
                    key={invoice.id}
                    className="border-b border-border last:border-0 hover:bg-muted/50 transition-colors"
                  >
                    <td className="px-6 py-4 font-medium">{invoice.invoiceNumber}</td>
                    <td className="px-4 py-4 text-muted-foreground">
                      {invoice.purchaseOrder.poNumber}
                    </td>
                    <td className="px-4 py-4">{formatCents(invoiceAmountCents(invoice))}</td>
                    <td className="px-4 py-4 text-muted-foreground">
                      {invoice.submittedAt.toLocaleDateString(undefined, {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })}
                    </td>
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
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </AppShell>
  );
}
