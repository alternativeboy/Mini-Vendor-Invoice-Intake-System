import type { AppRole } from "@/types/next-auth";

export interface DemoPersonaDescriptor {
  id: string;
  role: AppRole;
  email: string;
  displayName: string;
  subtitle: string;
}

export const DEFAULT_DEMO_PERSONA_ID = "vendor-maria";
/** Kept here (not demo-session.ts) so edge middleware can import the name without pulling in next/headers. */
export const DEMO_PERSONA_COOKIE = "demo_persona_id";

/**
 * The fixed roster for demo bypass mode (see docs/adr/0005-demo-bypass-mode.md).
 * Vendor/Approver personas resolve to real seeded rows by email
 * (src/lib/account-lookup.ts); AP Clerk/Auditor have no backing row yet
 * (tickets #6/#7) so they're rendered from this descriptor alone.
 */
export const DEMO_PERSONAS: DemoPersonaDescriptor[] = [
  {
    id: "vendor-maria",
    role: "vendor",
    email: "maria.santos@example.com",
    displayName: "Maria Santos",
    subtitle: "Vendor · Apex Industrial",
  },
  {
    id: "approver-jordan",
    role: "approver",
    email: "jordan.lee@meridian-ap.example",
    displayName: "Jordan Lee",
    subtitle: "Department Head · DOA L1",
  },
  {
    id: "approver-priya",
    role: "approver",
    email: "priya.nair@meridian-ap.example",
    displayName: "Priya Nair",
    subtitle: "Finance Director · DOA L2",
  },
  {
    id: "approver-sam",
    role: "approver",
    email: "sam.okafor@meridian-ap.example",
    displayName: "Sam Okafor",
    subtitle: "CFO · DOA L3",
  },
  {
    id: "ap-clerk-elena",
    role: "ap-clerk",
    email: "elena.rodriguez@meridian-ap.example",
    displayName: "Elena Rodriguez",
    subtitle: "AP Clerk · 3-way match",
  },
  {
    id: "auditor-noah",
    role: "auditor",
    email: "noah.williams@meridian-ap.example",
    displayName: "Noah Williams",
    subtitle: "Auditor · Read-only",
  },
];

export function findDemoPersona(id: string): DemoPersonaDescriptor | undefined {
  return DEMO_PERSONAS.find((persona) => persona.id === id);
}

export function roleForDemoPersonaId(id: string): AppRole | undefined {
  return findDemoPersona(id)?.role;
}
