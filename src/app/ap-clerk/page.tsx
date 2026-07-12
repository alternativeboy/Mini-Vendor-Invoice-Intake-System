import { redirect } from "next/navigation";
import { AP_CLERK_NAV_ITEMS } from "@/components/ap-clerk-nav-items";
import { AppShell } from "@/components/app-shell";
import { getCurrentViewer } from "@/lib/current-viewer";
import { LOGIN_PATH, homePathForRole } from "@/lib/routes";

export default async function ApClerkPage() {
  const viewer = await getCurrentViewer();
  if (!viewer) {
    redirect(LOGIN_PATH);
  }
  if (viewer.role !== "ap-clerk") {
    redirect(homePathForRole(viewer.role));
  }

  return (
    <AppShell title="My Approvals" viewer={viewer} navItems={AP_CLERK_NAV_ITEMS}>
      <div className="rounded-lg border border-border bg-card p-10 text-center">
        <p className="text-sm font-semibold">AP Clerk queue is coming soon</p>
        <p className="mt-2 text-sm text-muted-foreground">
          Cross-band Exception monitoring and Escalation (ticket #6) hasn&apos;t been built yet
          &mdash; this persona is here so the demo switcher previews every Role from{" "}
          <span className="font-medium">CONTEXT.md</span>.
        </p>
      </div>
    </AppShell>
  );
}
