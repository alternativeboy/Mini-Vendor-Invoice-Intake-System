import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getApClerkByEmail } from "../ap-clerks";
import { prisma } from "../prisma";

const email = "ap-clerk-lookup-test@example.com";

describe("getApClerkByEmail", () => {
  beforeAll(async () => {
    await prisma.apClerk.upsert({
      where: { email },
      update: {},
      create: { email, name: "Test Clerk" },
    });
  });

  afterAll(async () => {
    await prisma.apClerk.delete({ where: { email } });
    await prisma.$disconnect();
  });

  it("returns the AP Clerk when the email matches a seeded row", async () => {
    const apClerk = await getApClerkByEmail(email);
    expect(apClerk?.email).toBe(email);
    expect(apClerk?.name).toBe("Test Clerk");
  });

  it("returns null when no AP Clerk matches", async () => {
    const apClerk = await getApClerkByEmail("nobody@example.com");
    expect(apClerk).toBeNull();
  });
});
