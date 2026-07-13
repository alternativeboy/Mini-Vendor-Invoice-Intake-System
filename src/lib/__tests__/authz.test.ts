import { describe, expect, it } from "vitest";
import type { Viewer } from "../current-viewer";
import { requireRole } from "../authz";

const approver: Viewer = {
  role: "approver",
  name: "Priya Nair",
  email: "priya.nair@meridian-ap.example",
  doaLevel: 2,
  isDemoMode: false,
};
const apClerk: Viewer = {
  role: "ap-clerk",
  name: "Elena Rodriguez",
  email: "elena.rodriguez@meridian-ap.example",
  isDemoMode: false,
};

describe("requireRole", () => {
  it("returns the narrowed viewer when the role matches", () => {
    const viewer = requireRole(approver, "approver", "nope");
    // Narrowed to the approver variant — doaLevel is accessible.
    expect(viewer.doaLevel).toBe(2);
  });

  it("throws for a null viewer", () => {
    expect(() => requireRole(null, "approver", "must be approver")).toThrow(/must be approver/);
  });

  it("rejects an AP Clerk attempting an Approver-only action (server-side, ticket #6)", () => {
    expect(() => requireRole(apClerk, "approver", "Only an Approver")).toThrow(/Only an Approver/);
  });

  it("rejects an Approver attempting an AP-Clerk-only action", () => {
    expect(() => requireRole(approver, "ap-clerk", "Only an AP Clerk")).toThrow(/Only an AP Clerk/);
  });
});
