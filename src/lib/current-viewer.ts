import { auth } from "@/auth";
import { resolveAccountByEmail } from "./account-lookup";
import { DEFAULT_DEMO_PERSONA_ID, findDemoPersona } from "./demo-personas";
import { getDemoPersonaId } from "./demo-session";

export type Viewer =
  | { role: "vendor"; name: string; email: string; vendorId: string; isDemoMode: boolean }
  | { role: "approver"; name: string; email: string; doaLevel: number; isDemoMode: boolean }
  | { role: "ap-clerk"; name: string; email: string; isDemoMode: boolean }
  | { role: "auditor"; name: string; email: string; isDemoMode: boolean };

async function viewerFromAccountEmail(email: string, isDemoMode: boolean): Promise<Viewer | null> {
  const account = await resolveAccountByEmail(email);
  if (!account) return null;

  if (account.role === "vendor") {
    return { role: "vendor", name: account.name, email: account.email, vendorId: account.id, isDemoMode };
  }

  if (account.role === "approver") {
    return {
      role: "approver",
      name: account.name,
      email: account.email,
      doaLevel: account.doaLevel,
      isDemoMode,
    };
  }

  return { role: "ap-clerk", name: account.name, email: account.email, isDemoMode };
}

/**
 * The unified "who is looking at this page" lookup — real Auth.js session if
 * one exists (dev-login or Entra ID), else the demo-persona cookie (see
 * docs/adr/0005-demo-bypass-mode.md). A real session always wins so that
 * `?auth=true`'s forced sign-in isn't silently undercut by a stale demo
 * cookie from earlier browsing.
 */
export async function getCurrentViewer(): Promise<Viewer | null> {
  const session = await auth();
  if (session?.user?.email) {
    return viewerFromAccountEmail(session.user.email, false);
  }

  const personaId = await getDemoPersonaId();
  const persona = findDemoPersona(personaId) ?? findDemoPersona(DEFAULT_DEMO_PERSONA_ID);
  if (!persona) return null;

  // Roles backed by a real table (Vendor, Approver, AP Clerk) resolve from
  // the DB so the demo persona carries real data; Auditor has no table yet
  // (ticket #7), so it stays a synthetic viewer from the roster descriptor.
  if (persona.role !== "auditor") {
    return viewerFromAccountEmail(persona.email, true);
  }

  return { role: persona.role, name: persona.displayName, email: persona.email, isDemoMode: true };
}
