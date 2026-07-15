import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { NAV_ITEMS_BY_ROLE } from "@/components/nav-items-by-role";
import { getCurrentViewer } from "@/lib/current-viewer";
import { LOGIN_PATH } from "@/lib/routes";

/**
 * Shell for every authenticated workspace page. Rendering the sidebar + header
 * here (rather than inside each page) keeps them mounted across navigation, so
 * switching pages only re-renders the content area — that's where `loading.tsx`
 * shows its spinner. Role-specific guards stay in the individual pages.
 */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const viewer = await getCurrentViewer();
  if (!viewer) {
    redirect(LOGIN_PATH);
  }

  return (
    <AppShell viewer={viewer} navItems={NAV_ITEMS_BY_ROLE[viewer.role]}>
      {children}
    </AppShell>
  );
}
