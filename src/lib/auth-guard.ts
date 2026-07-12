import type { AppRole } from "@/types/next-auth";
import { APPROVER_HOME_PATH, LOGIN_PATH, VENDOR_HOME_PATH, homePathForRole } from "./routes";

export interface AuthState {
  isAuthenticated: boolean;
  role?: AppRole;
}

/**
 * Pure redirect decision for the auth guard middleware — kept free of
 * Next.js/Auth.js types so it's testable without a request/session fixture.
 */
export function resolveAuthRedirect(auth: AuthState, pathname: string): string | null {
  const isLoginPage = pathname === LOGIN_PATH;

  if (!auth.isAuthenticated) {
    return isLoginPage ? null : LOGIN_PATH;
  }

  const homePath = homePathForRole(auth.role);

  if (isLoginPage) {
    return homePath;
  }

  // Cross-role page access is blocked at the guard, not just hidden in nav —
  // "Role-based access" (PROJECT_BRIEF.md) applies to routing too.
  if (auth.role === "vendor" && pathname.startsWith(APPROVER_HOME_PATH)) {
    return homePath;
  }
  if (auth.role === "approver" && pathname.startsWith(VENDOR_HOME_PATH)) {
    return homePath;
  }

  return null;
}
