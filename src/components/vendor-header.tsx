import Link from "next/link";
import { signOut } from "@/auth";
import { LOGIN_PATH } from "@/lib/routes";

export function VendorHeader({ title, vendorName }: { title: string; vendorName?: string | null }) {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-background/95 backdrop-blur px-4 md:px-8">
      <div className="flex items-center gap-6">
        <h1 className="text-lg font-semibold">{title}</h1>
        <nav className="hidden sm:flex items-center gap-4 text-sm">
          <Link href="/invoices" className="text-muted-foreground hover:text-foreground transition-colors">
            My Invoices
          </Link>
          <Link
            href="/invoices/submit"
            className="text-muted-foreground hover:text-foreground transition-colors"
          >
            Submit Invoice
          </Link>
          <Link href="/audit" className="text-muted-foreground hover:text-foreground transition-colors">
            Audit Trail
          </Link>
        </nav>
      </div>
      <div className="flex items-center gap-4">
        <span className="text-sm text-muted-foreground">{vendorName}</span>
        <form
          action={async () => {
            "use server";
            await signOut({ redirectTo: LOGIN_PATH });
          }}
        >
          <button
            type="submit"
            className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            Sign out
          </button>
        </form>
      </div>
    </header>
  );
}
