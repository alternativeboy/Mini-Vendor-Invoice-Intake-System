"use server";

import { redirect } from "next/navigation";
import { signOut } from "@/auth";
import { DEFAULT_DEMO_PERSONA_ID, findDemoPersona } from "@/lib/demo-personas";
import { getDemoPersonaId, setDemoPersonaId } from "@/lib/demo-session";
import { homePathForRole } from "@/lib/routes";

export async function switchDemoPersonaAction(personaId: string) {
  const persona = findDemoPersona(personaId);
  if (!persona) return;

  await setDemoPersonaId(personaId);
  redirect(homePathForRole(persona.role));
}

/**
 * Signing out of a real session falls back to demo bypass mode — a real
 * sign-in was opt-in, so ending it shouldn't strand the visitor on a sign-in
 * wall. Resolves the demo persona's home directly (rather than redirecting
 * to "/" and letting the root page resolve it) so there's only one redirect
 * hop, not two, for the client to race against.
 */
export async function signOutAction() {
  const personaId = await getDemoPersonaId();
  const persona = findDemoPersona(personaId) ?? findDemoPersona(DEFAULT_DEMO_PERSONA_ID);
  await signOut({ redirectTo: homePathForRole(persona?.role) });
}
