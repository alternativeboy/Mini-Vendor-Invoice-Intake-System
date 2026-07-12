/**
 * The dev-only Credentials provider must never activate in production, even
 * if AUTH_DEV_LOGIN is left set by mistake in a deploy environment.
 */
export function isDevLoginEnabled(): boolean {
  return process.env.NODE_ENV !== "production" && process.env.AUTH_DEV_LOGIN === "1";
}
