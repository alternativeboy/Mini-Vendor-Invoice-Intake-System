import type { AppRole } from "@/types/next-auth";
import { LOGIN_PATH, homePathForRole, isPathBlockedForRole } from "./routes";

export interface AuthState {
  /** A real Auth.js session (dev-login or Entra ID) — not the demo cookie. */
  hasRealSession: boolean;
  /** The `?auth=true` feature flag: forces real authentication. */
  requiresRealAuth: boolean;
  /** The real session's role, or the active demo persona's role otherwise. */
  role: AppRole;
}

/**
 * Pure redirect decision for the auth guard middleware — kept free of
 * Next.js/Auth.js types so it's testable without a request/session fixture.
 *
 * Demo bypass mode (see docs/adr/0005-demo-bypass-mode.md) means "no real
 * session" is no longer sufficient reason to force /login — only
 * `requiresRealAuth` (the `?auth=true` flag) does that, and only when there
 * isn't a real session already covering it.
 */
export function resolveAuthRedirect(auth: AuthState, pathname: string): string | null {
  const isLoginPage = pathname === LOGIN_PATH;

  if (auth.requiresRealAuth && !auth.hasRealSession) {
    return isLoginPage ? null : LOGIN_PATH;
  }

  const homePath = homePathForRole(auth.role);

  if (auth.hasRealSession && isLoginPage) {
    return homePath;
  }

  if (isPathBlockedForRole(auth.role, pathname)) {
    return homePath;
  }

  return null;
}
