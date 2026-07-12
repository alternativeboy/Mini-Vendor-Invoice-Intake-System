import { auth, signOut } from "@/auth";
import { LOGIN_PATH } from "@/lib/routes";

export default async function InvoicesPage() {
  const session = await auth();

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-background/95 backdrop-blur px-4 md:px-8">
        <h1 className="text-lg font-semibold">My Invoices</h1>
        <div className="flex items-center gap-4">
          <span className="text-sm text-muted-foreground">{session?.user?.name}</span>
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

      <main className="p-4 md:p-8">
        <div className="rounded-lg border border-border bg-card p-10 text-center">
          <p className="text-sm text-muted-foreground">
            No invoices yet. Once you submit one, it will show up here.
          </p>
        </div>
      </main>
    </div>
  );
}
