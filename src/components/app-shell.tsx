import Link from "next/link";
import type { Viewer } from "@/lib/current-viewer";
import { NavIcon, type NavIconName } from "./nav-icon";
import { UserMenu } from "./user-menu";

export interface AppNavItem {
  href: string;
  label: string;
  icon: NavIconName;
}

export function AppShell({
  title,
  viewer,
  navItems,
  children,
}: {
  title: string;
  viewer: Viewer;
  navItems: AppNavItem[];
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen bg-background">
      <aside className="flex w-64 shrink-0 flex-col bg-primary text-primary-foreground">
        <div className="flex items-center gap-3 px-6 py-6">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 font-display text-sm font-semibold">
            M
          </div>
          <div className="leading-tight">
            <p className="font-display text-base font-semibold">Meridian AP</p>
            <p className="text-xs text-primary-foreground/70">by SUNSU</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-3">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-primary-foreground/90 transition-colors hover:bg-white/10"
            >
              <NavIcon name={item.icon} />
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex h-1.5">
          <div className="flex-1 bg-brand-blue" />
          <div className="flex-1 bg-brand-green" />
          <div className="flex-1 bg-brand-yellow" />
          <div className="flex-1 bg-brand-pink" />
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-background/95 px-4 backdrop-blur md:px-8">
          <h1 className="font-display text-2xl font-semibold">{title}</h1>
          <UserMenu viewer={viewer} />
        </header>

        <main className="space-y-6 p-4 md:p-8">{children}</main>
      </div>
    </div>
  );
}
