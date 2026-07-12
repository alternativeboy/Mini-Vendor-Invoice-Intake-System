"use client";

import Link from "next/link";
import { useState } from "react";
import { devLoginAction, entraLoginAction } from "./actions";

export function LoginTabs({
  devLoginEnabled,
  entraConfigured,
}: {
  devLoginEnabled: boolean;
  entraConfigured: boolean;
}) {
  const [tab, setTab] = useState<"vendor" | "staff">("vendor");

  return (
    <div className="rounded-2xl border border-border bg-card text-card-foreground shadow-sm p-6 space-y-6">
      <div className="flex rounded-xl bg-muted p-1">
        <button
          type="button"
          onClick={() => setTab("vendor")}
          className={`flex-1 rounded-lg py-2 text-sm font-semibold transition-colors ${
            tab === "vendor"
              ? "bg-card shadow-sm text-foreground"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Vendor
        </button>
        <button
          type="button"
          onClick={() => setTab("staff")}
          className={`flex-1 rounded-lg py-2 text-sm font-semibold transition-colors ${
            tab === "staff"
              ? "bg-card shadow-sm text-foreground"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Approver / Staff
        </button>
      </div>

      {tab === "vendor" ? (
        <div className="space-y-4">
          <div>
            <h2 className="text-base font-semibold">Vendor sign in</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Access your invoices and submission status.
            </p>
          </div>

          {devLoginEnabled ? (
            <form action={devLoginAction} className="space-y-3">
              <div className="space-y-2">
                <label htmlFor="vendor-email" className="text-sm font-medium leading-none">
                  Email (dev login)
                </label>
                <input
                  id="vendor-email"
                  name="email"
                  type="email"
                  required
                  placeholder="maria.santos@example.com"
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
              >
                Continue
              </button>
              <p className="text-xs text-muted-foreground text-center">
                Dev-only login — no password, disabled in production.
              </p>
            </form>
          ) : (
            <p className="text-sm text-muted-foreground text-center">
              No Vendor sign-in method is configured.
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div>
            <h2 className="text-base font-semibold">Approver &amp; staff sign in</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Uses your organization account via single sign-on.
            </p>
          </div>

          {entraConfigured && (
            <form action={entraLoginAction}>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 rounded-md border border-input bg-background px-4 py-2.5 text-sm font-medium hover:bg-accent transition-colors"
              >
                Sign in with Microsoft
              </button>
            </form>
          )}

          {devLoginEnabled && (
            <form action={devLoginAction} className="space-y-3">
              <div className="space-y-2">
                <label htmlFor="staff-email" className="text-sm font-medium leading-none">
                  Email (dev login)
                </label>
                <input
                  id="staff-email"
                  name="email"
                  type="email"
                  required
                  placeholder="jordan.lee@meridian-ap.example"
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
              >
                Continue
              </button>
              <p className="text-xs text-muted-foreground text-center">
                Dev-only login — no password, disabled in production.
              </p>
            </form>
          )}

          {!entraConfigured && !devLoginEnabled && (
            <p className="text-sm text-muted-foreground text-center">
              No sign-in method is configured. Set AUTH_MICROSOFT_ENTRA_ID_ID/SECRET or
              AUTH_DEV_LOGIN=1 (non-production only).
            </p>
          )}
        </div>
      )}

      <p className="text-xs text-muted-foreground text-center border-t border-border pt-4">
        Not signing in for real?{" "}
        <Link href="/" className="text-primary font-medium">
          Back to the demo &rarr;
        </Link>
      </p>
    </div>
  );
}
