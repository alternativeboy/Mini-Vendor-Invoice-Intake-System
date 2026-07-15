"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { STATUS_LABELS, STATUS_STYLES, formatCents } from "@/lib/invoice-status";

export interface VendorInvoiceRow {
  id: string;
  invoiceNumber: string;
  poNumber: string;
  amountCents: number;
  submittedAtISO: string;
  status: string;
  exceptionReason: string | null;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function VendorInvoiceTable({ rows }: { rows: VendorInvoiceRow[] }) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");

  const statuses = useMemo(() => [...new Set(rows.map((r) => r.status))], [rows]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((row) => {
      if (status && row.status !== status) return false;
      if (!q) return true;
      return `${row.invoiceNumber} ${row.poNumber}`.toLowerCase().includes(q);
    });
  }, [rows, search, status]);

  return (
    <div className="rounded-lg border border-border bg-card text-card-foreground shadow-sm">
      <div className="flex flex-col gap-3 p-6 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search invoice or PO number…"
          aria-label="Search invoices"
          className="h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring sm:w-72"
        />
        <div className="flex items-center gap-2">
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            aria-label="Filter by status"
            className="h-10 rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="">All statuses</option>
            {statuses.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s] ?? s}
              </option>
            ))}
          </select>
          <Link
            href="/invoices/submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow hover:bg-primary/90 transition-colors"
          >
            Submit invoice
          </Link>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-y border-border bg-muted/50">
              <th className="h-12 px-6 text-left font-medium text-muted-foreground">Invoice #</th>
              <th className="h-12 px-4 text-left font-medium text-muted-foreground">PO #</th>
              <th className="h-12 px-4 text-left font-medium text-muted-foreground">Amount</th>
              <th className="h-12 px-4 text-left font-medium text-muted-foreground">Submitted</th>
              <th className="h-12 px-4 text-left font-medium text-muted-foreground">Status</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-10 text-center text-sm text-muted-foreground">
                  No matching invoices.
                </td>
              </tr>
            ) : (
              filtered.map((invoice) => (
                <tr
                  key={invoice.id}
                  className="border-b border-border last:border-0 hover:bg-muted/50 transition-colors"
                >
                  <td className="px-6 py-4 font-medium">{invoice.invoiceNumber}</td>
                  <td className="px-4 py-4 text-muted-foreground">{invoice.poNumber}</td>
                  <td className="px-4 py-4">{formatCents(invoice.amountCents)}</td>
                  <td className="px-4 py-4 text-muted-foreground">
                    {formatDate(invoice.submittedAtISO)}
                  </td>
                  <td className="px-4 py-4">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLES[invoice.status]}`}
                    >
                      {STATUS_LABELS[invoice.status]}
                    </span>
                    {invoice.status === "exception" && invoice.exceptionReason && (
                      <p className="mt-1 text-xs text-muted-foreground">{invoice.exceptionReason}</p>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
