import { cache } from "react";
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

  return { role: account.role, name: account.name, email: account.email, isDemoMode };
}

/**
 * The unified "who is looking at this page" lookup — real Auth.js session if
 * one exists (dev-login or Entra ID), else the demo-persona cookie (see
 * docs/adr/0005-demo-bypass-mode.md). A real session always wins so that
 * `?auth=true`'s forced sign-in isn't silently undercut by a stale demo
 * cookie from earlier browsing.
 */
export const getCurrentViewer = cache(async function getCurrentViewer(): Promise<Viewer | null> {
  const session = await auth();
  if (session?.user?.email) {
    return viewerFromAccountEmail(session.user.email, false);
  }

  const personaId = await getDemoPersonaId();
  const persona = findDemoPersona(personaId) ?? findDemoPersona(DEFAULT_DEMO_PERSONA_ID);
  if (!persona) return null;

  // Every Role is backed by its own table (ADR-0004), so a demo persona
  // always resolves to a real seeded row.
  return viewerFromAccountEmail(persona.email, true);
});
