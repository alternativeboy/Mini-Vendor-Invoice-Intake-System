import { describe, expect, it } from "vitest";
import {
  DEFAULT_DEMO_PERSONA_ID,
  DEMO_PERSONAS,
  findDemoPersona,
  roleForDemoPersonaId,
} from "../demo-personas";

describe("findDemoPersona", () => {
  it("finds a persona by id", () => {
    expect(findDemoPersona("approver-sam")?.displayName).toBe("Sam Okafor");
  });

  it("returns undefined for an unknown id", () => {
    expect(findDemoPersona("nobody")).toBeUndefined();
  });

  it("the default persona id resolves to a real persona", () => {
    expect(findDemoPersona(DEFAULT_DEMO_PERSONA_ID)).toBeDefined();
  });

  it("every persona has a unique id", () => {
    const ids = DEMO_PERSONAS.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("roleForDemoPersonaId", () => {
  it("returns the role for a known persona", () => {
    expect(roleForDemoPersonaId("ap-clerk-elena")).toBe("ap-clerk");
    expect(roleForDemoPersonaId("auditor-noah")).toBe("auditor");
    expect(roleForDemoPersonaId("vendor-maria")).toBe("vendor");
  });

  it("returns undefined for an unknown id", () => {
    expect(roleForDemoPersonaId("nobody")).toBeUndefined();
  });
});
