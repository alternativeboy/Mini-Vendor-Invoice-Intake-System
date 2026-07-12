import { describe, expect, it } from "vitest";
import { resolveAuthRedirect } from "../auth-guard";

describe("resolveAuthRedirect", () => {
  describe("demo bypass mode (no ?auth=true)", () => {
    it("never forces /login, even with no real session", () => {
      expect(
        resolveAuthRedirect(
          { hasRealSession: false, requiresRealAuth: false, role: "vendor" },
          "/invoices",
        ),
      ).toBeNull();
    });

    it("lets a demo-mode visitor deliberately stay on /login to sign in for real", () => {
      expect(
        resolveAuthRedirect(
          { hasRealSession: false, requiresRealAuth: false, role: "vendor" },
          "/login",
        ),
      ).toBeNull();
    });

    it("still enforces role-scoped routing for the active demo persona", () => {
      expect(
        resolveAuthRedirect(
          { hasRealSession: false, requiresRealAuth: false, role: "vendor" },
          "/approvals",
        ),
      ).toBe("/invoices");
      expect(
        resolveAuthRedirect(
          { hasRealSession: false, requiresRealAuth: false, role: "approver" },
          "/invoices",
        ),
      ).toBe("/approvals");
    });

    it("routes each of the 4 roles to their own home", () => {
      expect(
        resolveAuthRedirect(
          { hasRealSession: false, requiresRealAuth: false, role: "ap-clerk" },
          "/invoices",
        ),
      ).toBe("/ap-clerk");
      expect(
        resolveAuthRedirect(
          { hasRealSession: false, requiresRealAuth: false, role: "auditor" },
          "/invoices",
        ),
      ).toBe("/audit");
    });

    it("lets any role stay on the shared /audit page", () => {
      for (const role of ["vendor", "approver", "ap-clerk", "auditor"] as const) {
        expect(
          resolveAuthRedirect({ hasRealSession: false, requiresRealAuth: false, role }, "/audit"),
        ).toBeNull();
      }
    });

    it("does not block a path that merely shares a prefix with another role's home", () => {
      // "/invoicesArchive" isn't under "/invoices" — a naive startsWith check
      // would wrongly treat it as Vendor's exclusive path.
      expect(
        resolveAuthRedirect(
          { hasRealSession: false, requiresRealAuth: false, role: "approver" },
          "/invoicesArchive",
        ),
      ).toBeNull();
    });
  });

  describe("?auth=true forces real authentication", () => {
    it("redirects to /login when no real session exists", () => {
      expect(
        resolveAuthRedirect(
          { hasRealSession: false, requiresRealAuth: true, role: "vendor" },
          "/invoices",
        ),
      ).toBe("/login");
    });

    it("lets an unauthenticated visitor stay on /login", () => {
      expect(
        resolveAuthRedirect(
          { hasRealSession: false, requiresRealAuth: true, role: "vendor" },
          "/login",
        ),
      ).toBeNull();
    });

    it("does not force /login once a real session exists", () => {
      expect(
        resolveAuthRedirect(
          { hasRealSession: true, requiresRealAuth: true, role: "vendor" },
          "/invoices",
        ),
      ).toBeNull();
    });
  });

  describe("real session", () => {
    it("sends a really-authenticated visitor away from /login to their role's home", () => {
      expect(
        resolveAuthRedirect(
          { hasRealSession: true, requiresRealAuth: false, role: "approver" },
          "/login",
        ),
      ).toBe("/approvals");
    });

    it("still enforces role-scoped routing", () => {
      expect(
        resolveAuthRedirect(
          { hasRealSession: true, requiresRealAuth: false, role: "vendor" },
          "/approvals",
        ),
      ).toBe("/invoices");
    });

    it("lets a really-authenticated visitor stay on their own page", () => {
      expect(
        resolveAuthRedirect(
          { hasRealSession: true, requiresRealAuth: false, role: "vendor" },
          "/invoices",
        ),
      ).toBeNull();
    });
  });
});
