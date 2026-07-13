import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getAuditorByEmail } from "../auditors";
import { prisma } from "../prisma";

const email = "auditor-lookup-test@example.com";

describe("getAuditorByEmail", () => {
  beforeAll(async () => {
    await prisma.auditor.upsert({
      where: { email },
      update: {},
      create: { email, name: "Test Auditor" },
    });
  });

  afterAll(async () => {
    await prisma.auditor.delete({ where: { email } });
    await prisma.$disconnect();
  });

  it("returns the Auditor when the email matches a seeded row", async () => {
    const auditor = await getAuditorByEmail(email);
    expect(auditor?.email).toBe(email);
    expect(auditor?.name).toBe("Test Auditor");
  });

  it("returns null when no Auditor matches", async () => {
    const auditor = await getAuditorByEmail("nobody@example.com");
    expect(auditor).toBeNull();
  });
});
