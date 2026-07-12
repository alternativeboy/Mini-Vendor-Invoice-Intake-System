"use client";

import { useActionState, useMemo, useState } from "react";
import { submitInvoiceAction, type SubmitInvoiceState } from "./actions";

interface PurchaseOrderOption {
  id: string;
  poNumber: string;
  item: string;
  quantity: number;
  unitPriceCents: number;
  goodsReceipt: { quantityReceived: number } | null;
}

const initialState: SubmitInvoiceState = {};

function formatCents(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

export function SubmitInvoiceForm({ purchaseOrders }: { purchaseOrders: PurchaseOrderOption[] }) {
  const [state, formAction, isPending] = useActionState(submitInvoiceAction, initialState);
  const [selectedId, setSelectedId] = useState("");

  const selected = useMemo(
    () => purchaseOrders.find((po) => po.id === selectedId) ?? null,
    [purchaseOrders, selectedId],
  );

  return (
    <form action={formAction} className="space-y-6">
      <div className="rounded-lg border border-border bg-card text-card-foreground shadow-sm">
        <div className="p-6 border-b border-border">
          <h2 className="text-base font-semibold">Reference a purchase order</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Select the PO this invoice is billing against.
          </p>
        </div>
        <div className="p-6 space-y-4">
          <div className="space-y-2">
            <label htmlFor="purchaseOrderId" className="text-sm font-medium leading-none">
              PO number
            </label>
            <select
              id="purchaseOrderId"
              name="purchaseOrderId"
              required
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="">Select a purchase order...</option>
              {purchaseOrders.map((po) => (
                <option key={po.id} value={po.id}>
                  {po.poNumber} — {po.item}, {po.quantity} units
                </option>
              ))}
            </select>
          </div>

          {selected && (
            <div data-testid="po-detail" className="rounded-md border border-border bg-muted/40 p-4">
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground text-xs">Item</p>
                  <p className="font-medium">{selected.item}</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Ordered qty</p>
                  <p className="font-medium">{selected.quantity}</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Unit price</p>
                  <p className="font-medium">{formatCents(selected.unitPriceCents)}</p>
                </div>
              </div>
              <div className="mt-3 pt-3 border-t border-border text-xs text-muted-foreground">
                Goods receipt on file:{" "}
                <span className="font-medium text-foreground">
                  {selected.goodsReceipt?.quantityReceived ?? "—"} units received
                </span>
                . Your invoice quantity/price will be compared to both.
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="rounded-lg border border-border bg-card text-card-foreground shadow-sm">
        <div className="p-6 border-b border-border">
          <h2 className="text-base font-semibold">Invoice details</h2>
        </div>
        <div className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label htmlFor="invoiceNumber" className="text-sm font-medium leading-none">
                Invoice number
              </label>
              <input
                id="invoiceNumber"
                name="invoiceNumber"
                type="text"
                required
                placeholder="e.g. AIS-2026-0714"
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="quantityBilled" className="text-sm font-medium leading-none">
                Quantity billed
              </label>
              <input
                id="quantityBilled"
                name="quantityBilled"
                type="number"
                min="1"
                step="1"
                required
                placeholder="500"
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="unitPrice" className="text-sm font-medium leading-none">
                Unit price
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                  $
                </span>
                <input
                  id="unitPrice"
                  name="unitPrice"
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                  placeholder="24.90"
                  className="flex h-10 w-full rounded-md border border-input bg-background pl-6 pr-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="pdf" className="text-sm font-medium leading-none">
              Invoice PDF
            </label>
            <input
              id="pdf"
              name="pdf"
              type="file"
              accept="application/pdf"
              required
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm file:mr-3 file:rounded-sm file:border-0 file:bg-secondary file:px-2 file:py-1 file:text-xs"
            />
            <p className="text-xs text-muted-foreground">PDF up to 10MB</p>
          </div>

          {state.error && (
            <p role="alert" className="text-sm text-destructive">
              {state.error}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow hover:bg-primary/90 transition-colors disabled:opacity-50"
            >
              {isPending ? "Submitting..." : "Submit for matching"}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
