import { isDevLoginEnabled, isEntraConfigured } from "@/lib/auth-providers";
import { LoginTabs } from "./login-tabs";

export default function LoginPage() {
  const devLoginEnabled = isDevLoginEnabled();
  const entraConfigured = isEntraConfigured();

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="w-full max-w-md">
        <div className="flex flex-col items-center gap-2 mb-8">
          <div className="h-14 w-14 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-display font-semibold text-lg">
            M
          </div>
          <span className="font-display text-xl font-semibold">Meridian AP</span>
          <span className="text-sm text-muted-foreground">Vendor Invoice Intake System</span>
        </div>

        <LoginTabs devLoginEnabled={devLoginEnabled} entraConfigured={entraConfigured} />

        <p className="text-xs text-muted-foreground text-center mt-6">
          © 2026 Meridian AP · Internal portfolio demo
        </p>
      </div>
    </div>
  );
}
