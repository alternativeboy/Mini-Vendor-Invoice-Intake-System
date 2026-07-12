const LOGIN_PATH = "/login";
const DEFAULT_AUTHENTICATED_PATH = "/invoices";

/**
 * Pure redirect decision for the auth guard middleware — kept free of
 * Next.js/Auth.js types so it's testable without a request/session fixture.
 */
export function resolveAuthRedirect(
  isAuthenticated: boolean,
  pathname: string,
): string | null {
  const isLoginPage = pathname === LOGIN_PATH;

  if (!isAuthenticated && !isLoginPage) {
    return LOGIN_PATH;
  }

  if (isAuthenticated && isLoginPage) {
    return DEFAULT_AUTHENTICATED_PATH;
  }

  return null;
}
