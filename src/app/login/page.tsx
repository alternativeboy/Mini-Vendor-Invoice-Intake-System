import { signIn } from "@/auth";
import { resolveAccountByEmail } from "@/lib/account-lookup";
import { isDevLoginEnabled, isEntraConfigured } from "@/lib/auth-providers";
import { homePathForRole, VENDOR_HOME_PATH } from "@/lib/routes";

async function resolveRoleForEmail(email: unknown): Promise<"vendor" | "approver" | undefined> {
  if (typeof email !== "string") return undefined;
  const account = await resolveAccountByEmail(email);
  return account?.role;
}

export default function LoginPage() {
  const devLoginEnabled = isDevLoginEnabled();
  const entraConfigured = isEntraConfigured();

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="w-full max-w-md">
        <div className="flex flex-col items-center gap-2 mb-8">
          <div className="h-11 w-11 rounded-lg bg-primary flex items-center justify-center text-primary-foreground font-bold">
            M
          </div>
          <span className="text-lg font-semibold">Meridian AP</span>
          <span className="text-sm text-muted-foreground">Vendor Invoice Intake System</span>
        </div>

        <div className="rounded-lg border border-border bg-card text-card-foreground shadow-sm p-6 space-y-6">
          {entraConfigured && (
            <form
              action={async () => {
                "use server";
                await signIn("microsoft-entra-id", { redirectTo: VENDOR_HOME_PATH });
              }}
            >
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2.5 text-sm font-medium hover:bg-accent transition-colors"
              >
                Sign in with Microsoft
              </button>
            </form>
          )}

          {devLoginEnabled && (
            <form
              action={async (formData: FormData) => {
                "use server";
                const email = formData.get("email");
                const role = await resolveRoleForEmail(email);
                await signIn("dev-login", {
                  email,
                  redirectTo: homePathForRole(role),
                });
              }}
              className="space-y-3"
            >
              <div className="space-y-2">
                <label htmlFor="email" className="text-sm font-medium leading-none">
                  Email (dev login)
                </label>
                <input
                  id="email"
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
                Dev-only login — Vendor or Approver email, no password. Disabled in production.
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
      </div>
    </div>
  );
}
