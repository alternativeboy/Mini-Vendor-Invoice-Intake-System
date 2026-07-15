"use client";

import { Fragment, useActionState, useMemo, useState } from "react";
import type { ChainVerification } from "@/lib/audit-verify";
import { reVerifyChainAction } from "./actions";

export interface AuditRow {
  id: string;
  createdAtISO: string;
  eventType: string;
  actor: string;
  entityId: string;
  invoiceNumber: string | null;
  before: unknown;
  after: unknown;
  prevHash: string | null;
  hash: string;
}

function formatTimestamp(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function VerificationBanner({
  verification,
  pending,
  formAction,
}: {
  verification: ChainVerification;
  pending: boolean;
  formAction: (formData: FormData) => void;
}) {
  const ok = verification.ok;
  return (
    <div
      className={`flex flex-col gap-3 rounded-2xl border p-5 sm:flex-row sm:items-center sm:justify-between ${
        ok ? "border-brand-green/30 bg-brand-green/10" : "border-primary/30 bg-primary/10"
      }`}
    >
      <div>
        <p
          className={`font-display text-base font-semibold ${ok ? "text-brand-green" : "text-primary"}`}
        >
          {pending ? "Verifying…" : ok ? "Hash chain intact" : "Hash chain integrity check FAILED"}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          {ok
            ? `${verification.verifiedCount} events verified · each record's hash recomputes from the previous record's stored hash.`
            : `Verified ${verification.verifiedCount} events before a ${verification.brokenAt?.reason} at event ${verification.brokenAt?.id}.`}
        </p>
      </div>
      <form action={formAction}>
        <button
          type="submit"
          disabled={pending}
          data-testid="reverify-button"
          className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium hover:bg-accent transition-colors disabled:opacity-50"
        >
          Re-verify chain
        </button>
      </form>
    </div>
  );
}

export function AuditTrail({
  rows,
  initialVerification,
}: {
  rows: AuditRow[];
  initialVerification: ChainVerification;
}) {
  const [verification, verifyAction, pending] = useActionState(
    reVerifyChainAction,
    initialVerification,
  );

  const [search, setSearch] = useState("");
  const [eventType, setEventType] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const eventTypes = useMemo(() => [...new Set(rows.map((r) => r.eventType))].sort(), [rows]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((row) => {
      if (eventType && row.eventType !== eventType) return false;
      if (!q) return true;
      const haystack =
        `${row.invoiceNumber ?? ""} ${row.actor} ${row.eventType} ${row.entityId}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [rows, search, eventType]);

  return (
    <div className="space-y-6">
      <VerificationBanner verification={verification} pending={pending} formAction={verifyAction} />

      <div className="rounded-lg border border-border bg-card text-card-foreground shadow-sm">
        <div className="flex flex-col gap-3 p-6 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold">Events</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Append-only. No record can be updated or deleted at the database level.
            </p>
          </div>
          <div className="flex gap-2">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search invoice, actor…"
              aria-label="Search audit trail"
              className="h-10 w-56 rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <select
              value={eventType}
              onChange={(e) => setEventType(e.target.value)}
              aria-label="Filter by event type"
              className="h-10 rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="">All events</option>
              {eventTypes.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-y border-border bg-muted/50">
                <th className="h-12 px-6 text-left font-medium text-muted-foreground">Timestamp</th>
                <th className="h-12 px-4 text-left font-medium text-muted-foreground">Event</th>
                <th className="h-12 px-4 text-left font-medium text-muted-foreground">Invoice</th>
                <th className="h-12 px-4 text-left font-medium text-muted-foreground">Actor</th>
                <th className="h-12 px-4 text-left font-medium text-muted-foreground">Hash</th>
                <th className="h-12 px-6 text-right font-medium text-muted-foreground">Detail</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-sm text-muted-foreground">
                    No matching events.
                  </td>
                </tr>
              ) : (
                filtered.map((row) => {
                  const expanded = expandedId === row.id;
                  return (
                    <Fragment key={row.id}>
                      <tr className="border-b border-border last:border-0 hover:bg-muted/50 transition-colors">
                        <td className="px-6 py-4 text-muted-foreground whitespace-nowrap">
                          {formatTimestamp(row.createdAtISO)}
                        </td>
                        <td className="px-4 py-4">
                          <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold bg-secondary text-secondary-foreground">
                            {row.eventType}
                          </span>
                        </td>
                        <td className="px-4 py-4 font-medium">{row.invoiceNumber ?? "—"}</td>
                        <td className="px-4 py-4 text-muted-foreground">{row.actor}</td>
                        <td className="px-4 py-4 font-mono text-xs text-muted-foreground">
                          {row.hash.slice(0, 12)}…
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button
                            type="button"
                            onClick={() => setExpandedId(expanded ? null : row.id)}
                            className="text-sm font-medium text-primary hover:underline"
                          >
                            {expanded ? "Hide" : "View"}
                          </button>
                        </td>
                      </tr>
                      {expanded && (
                        <tr className="border-b border-border bg-muted/30">
                          <td colSpan={6} className="px-6 py-4">
                            <dl className="grid gap-4 md:grid-cols-2">
                              <Field label="Hash">
                                <code className="break-all font-mono text-xs">{row.hash}</code>
                              </Field>
                              <Field label="Previous hash">
                                <code className="break-all font-mono text-xs">
                                  {row.prevHash ?? "— (chain head)"}
                                </code>
                              </Field>
                              <Field label="Before">
                                <JsonBlock value={row.before} />
                              </Field>
                              <Field label="After">
                                <JsonBlock value={row.after} />
                              </Field>
                            </dl>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="mt-1">{children}</dd>
    </div>
  );
}

function JsonBlock({ value }: { value: unknown }) {
  return (
    <pre className="overflow-x-auto rounded-md bg-background p-3 font-mono text-xs">
      {value === null || value === undefined ? "null" : JSON.stringify(value, null, 2)}
    </pre>
  );
}
