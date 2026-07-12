import { cookies } from "next/headers";
import { DEFAULT_DEMO_PERSONA_ID, DEMO_PERSONA_COOKIE, findDemoPersona } from "./demo-personas";

export async function getDemoPersonaId(): Promise<string> {
  const store = await cookies();
  const value = store.get(DEMO_PERSONA_COOKIE)?.value;
  return value && findDemoPersona(value) ? value : DEFAULT_DEMO_PERSONA_ID;
}

export async function setDemoPersonaId(id: string): Promise<void> {
  const store = await cookies();
  store.set(DEMO_PERSONA_COOKIE, id, { path: "/", httpOnly: true, sameSite: "lax" });
}
