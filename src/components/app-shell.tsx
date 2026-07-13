import type { Viewer } from "@/lib/current-viewer";
import type { NavIconName } from "./nav-icon";
import { SidebarNav } from "./sidebar-nav";
import { ThemeToggle } from "./theme-toggle";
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
            <p className="text-xs text-primary-foreground/70">Invoice Intake</p>
          </div>
        </div>

        <SidebarNav navItems={navItems} />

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
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <UserMenu viewer={viewer} />
          </div>
        </header>

        <main className="space-y-6 p-4 md:p-8">{children}</main>
      </div>
    </div>
  );
}
