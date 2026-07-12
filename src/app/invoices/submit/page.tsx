import { auth } from "@/auth";
import { AppHeader } from "@/components/app-header";
import { VENDOR_NAV_ITEMS } from "@/components/vendor-nav-items";
import { listPurchaseOrders } from "@/lib/purchase-orders";
import { SubmitInvoiceForm } from "./submit-invoice-form";

export default async function SubmitInvoicePage() {
  const [session, purchaseOrders] = await Promise.all([auth(), listPurchaseOrders()]);

  return (
    <div className="min-h-screen bg-background">
      <AppHeader title="Submit Invoice" userName={session?.user?.name} navItems={VENDOR_NAV_ITEMS} />

      <main className="p-4 md:p-8 max-w-3xl mx-auto space-y-6">
        <p className="text-sm text-muted-foreground -mt-2">
          Submitted invoices are automatically checked against the referenced purchase order and
          goods receipt (3-way match).
        </p>
        <SubmitInvoiceForm purchaseOrders={purchaseOrders} />
      </main>
    </div>
  );
}
