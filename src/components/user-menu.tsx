"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import type { Viewer } from "@/lib/current-viewer";
import { DEMO_PERSONAS } from "@/lib/demo-personas";
import { signOutAction, switchDemoPersonaAction } from "./demo-switcher-actions";
import { Spinner } from "./spinner";

function initials(name: string): string {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function PersonaSwitchButton({
  displayName,
  subtitle,
  isActive,
}: {
  displayName: string;
  subtitle: string;
  isActive: boolean;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className={`flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-accent disabled:pointer-events-none ${
        isActive ? "bg-accent" : ""
      }`}
    >
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground">
        {initials(displayName)}
      </span>
      <span className="flex flex-col leading-tight">
        <span className="text-sm font-medium">{displayName}</span>
        <span className="text-xs text-muted-foreground">{subtitle}</span>
      </span>
      {pending && <Spinner size="sm" className="ml-auto" />}
    </button>
  );
}

function viewerSubtitle(viewer: Viewer): string {
  switch (viewer.role) {
    case "vendor":
      return "Vendor";
    case "approver":
      return `Approver · DOA L${viewer.doaLevel}`;
    case "ap-clerk":
      return "AP Clerk";
    case "auditor":
      return "Auditor";
  }
}

export function UserMenu({ viewer }: { viewer: Viewer }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        data-testid="user-menu-trigger"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="flex items-center gap-2.5 rounded-full py-1 pr-2 hover:bg-accent transition-colors"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
          {initials(viewer.name)}
        </span>
        <span className="hidden sm:flex flex-col items-start leading-tight">
          <span className="text-sm font-semibold">{viewer.name}</span>
          <span className="text-xs text-muted-foreground">{viewerSubtitle(viewer)}</span>
        </span>
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 20 20"
          fill="currentColor"
          className="h-4 w-4 text-muted-foreground"
        >
          <path
            fillRule="evenodd"
            d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
            clipRule="evenodd"
          />
        </svg>
      </button>

      {open && (
        <div className="absolute right-0 z-40 mt-2 w-72 overflow-hidden rounded-xl border border-border bg-card shadow-lg">
          {viewer.isDemoMode ? (
            <>
              <p className="px-4 pb-2 pt-3 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                Viewing as (demo switcher)
              </p>
              <div className="max-h-80 overflow-y-auto">
                {DEMO_PERSONAS.map((persona) => (
                  <form key={persona.id} action={switchDemoPersonaAction.bind(null, persona.id)}>
                    <PersonaSwitchButton
                      displayName={persona.displayName}
                      subtitle={persona.subtitle}
                      isActive={persona.email === viewer.email}
                    />
                  </form>
                ))}
              </div>
              <div className="border-t border-border">
                <Link
                  href="/login"
                  className="flex items-center gap-2 px-4 py-3 text-sm text-muted-foreground transition-colors hover:bg-accent"
                >
                  Sign in for real &rarr;
                </Link>
              </div>
            </>
          ) : (
            <form action={signOutAction}>
              <button
                type="submit"
                className="flex w-full items-center gap-2 px-4 py-3 text-left text-sm transition-colors hover:bg-accent"
              >
                Sign out
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
