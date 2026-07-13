import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { StatCard } from "@/components/stat-card";
import { VENDOR_NAV_ITEMS } from "@/components/vendor-nav-items";
import { getCurrentViewer } from "@/lib/current-viewer";
import { invoiceAmountCents } from "@/lib/doa-rules";
import { listVendorInvoices } from "@/lib/invoices";
import { LOGIN_PATH, homePathForRole } from "@/lib/routes";
import { VendorInvoiceTable } from "./vendor-invoice-table";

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

  const rows = invoices.map((invoice) => ({
    id: invoice.id,
    invoiceNumber: invoice.invoiceNumber,
    poNumber: invoice.purchaseOrder.poNumber,
    amountCents: invoiceAmountCents(invoice),
    submittedAtISO: invoice.submittedAt.toISOString(),
    status: invoice.status,
    exceptionReason: invoice.exceptionReason,
  }));

  return (
    <AppShell title="My Invoices" viewer={viewer} navItems={VENDOR_NAV_ITEMS}>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Total invoices" value={invoices.length} color="blue" />
        <StatCard
          label="In approval"
          value={inApprovalCount}
          detail="Awaiting sign-off"
          color="yellow"
        />
        <StatCard label="Exceptions" value={exceptionCount} detail="Failed 3-way match" color="red" />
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
        <VendorInvoiceTable rows={rows} />
      )}
    </AppShell>
  );
}
