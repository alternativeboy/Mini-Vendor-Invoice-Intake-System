import { describe, expect, it } from "vitest";
import { resolveAuthRedirect } from "../auth-guard";

describe("resolveAuthRedirect", () => {
  it("sends an unauthenticated visitor to /login from a protected page", () => {
    expect(resolveAuthRedirect(false, "/invoices")).toBe("/login");
  });

  it("sends an authenticated visitor away from /login", () => {
    expect(resolveAuthRedirect(true, "/login")).toBe("/invoices");
  });

  it("lets an unauthenticated visitor stay on /login", () => {
    expect(resolveAuthRedirect(false, "/login")).toBeNull();
  });

  it("lets an authenticated visitor stay on a protected page", () => {
    expect(resolveAuthRedirect(true, "/invoices")).toBeNull();
  });
});
