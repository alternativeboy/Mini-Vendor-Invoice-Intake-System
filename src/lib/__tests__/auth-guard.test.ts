import { describe, expect, it } from "vitest";
import { resolveAuthRedirect } from "../auth-guard";

describe("resolveAuthRedirect", () => {
  it("sends an unauthenticated visitor to /login from a protected page", () => {
    expect(resolveAuthRedirect({ isAuthenticated: false }, "/invoices")).toBe("/login");
  });

  it("lets an unauthenticated visitor stay on /login", () => {
    expect(resolveAuthRedirect({ isAuthenticated: false }, "/login")).toBeNull();
  });

  it("sends an authenticated Vendor away from /login to /invoices", () => {
    expect(resolveAuthRedirect({ isAuthenticated: true, role: "vendor" }, "/login")).toBe(
      "/invoices",
    );
  });

  it("sends an authenticated Approver away from /login to /approvals", () => {
    expect(resolveAuthRedirect({ isAuthenticated: true, role: "approver" }, "/login")).toBe(
      "/approvals",
    );
  });

  it("lets a Vendor stay on /invoices", () => {
    expect(resolveAuthRedirect({ isAuthenticated: true, role: "vendor" }, "/invoices")).toBeNull();
  });

  it("lets an Approver stay on /approvals", () => {
    expect(
      resolveAuthRedirect({ isAuthenticated: true, role: "approver" }, "/approvals"),
    ).toBeNull();
  });

  it("redirects a Vendor away from the Approver queue back to their own home", () => {
    expect(resolveAuthRedirect({ isAuthenticated: true, role: "vendor" }, "/approvals")).toBe(
      "/invoices",
    );
  });

  it("redirects an Approver away from Vendor invoice pages back to their own home", () => {
    expect(resolveAuthRedirect({ isAuthenticated: true, role: "approver" }, "/invoices")).toBe(
      "/approvals",
    );
    expect(
      resolveAuthRedirect({ isAuthenticated: true, role: "approver" }, "/invoices/submit"),
    ).toBe("/approvals");
  });

  it("lets either role stay on the shared /audit page", () => {
    expect(resolveAuthRedirect({ isAuthenticated: true, role: "vendor" }, "/audit")).toBeNull();
    expect(resolveAuthRedirect({ isAuthenticated: true, role: "approver" }, "/audit")).toBeNull();
  });
});
