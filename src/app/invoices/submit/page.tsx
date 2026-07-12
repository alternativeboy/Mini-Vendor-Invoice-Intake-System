import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { VENDOR_NAV_ITEMS } from "@/components/vendor-nav-items";
import { getCurrentViewer } from "@/lib/current-viewer";
import { listPurchaseOrders } from "@/lib/purchase-orders";
import { LOGIN_PATH, homePathForRole } from "@/lib/routes";
import { SubmitInvoiceForm } from "./submit-invoice-form";

export default async function SubmitInvoicePage() {
  const viewer = await getCurrentViewer();
  if (!viewer) {
    redirect(LOGIN_PATH);
  }
  if (viewer.role !== "vendor") {
    redirect(homePathForRole(viewer.role));
  }

  const purchaseOrders = await listPurchaseOrders();

  return (
    <AppShell title="Submit Invoice" viewer={viewer} navItems={VENDOR_NAV_ITEMS}>
      <div className="max-w-3xl mx-auto space-y-6">
        <p className="text-sm text-muted-foreground -mt-2">
          Submitted invoices are automatically checked against the referenced purchase order and
          goods receipt (3-way match).
        </p>
        <SubmitInvoiceForm purchaseOrders={purchaseOrders} />
      </div>
    </AppShell>
  );
}
