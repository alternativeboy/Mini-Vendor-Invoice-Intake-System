/**
 * The dev-only Credentials provider must never activate in production, even
 * if AUTH_DEV_LOGIN is left set by mistake in a deploy environment.
 */
export function isDevLoginEnabled(): boolean {
  return process.env.NODE_ENV !== "production" && process.env.AUTH_DEV_LOGIN === "1";
}

/**
 * Single source of truth for "is the Entra ID provider registered" — both
 * clientId and clientSecret are required by auth.ts, so anything that decides
 * whether to show the Microsoft sign-in button must check the same pair.
 */
export function isEntraConfigured(): boolean {
  return Boolean(
    process.env.AUTH_MICROSOFT_ENTRA_ID_ID && process.env.AUTH_MICROSOFT_ENTRA_ID_SECRET,
  );
}
