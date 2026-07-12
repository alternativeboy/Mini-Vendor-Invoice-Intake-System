import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "../prisma";
import { getApproverByEmail } from "../approvers";

const email = "approver-lookup-test@example.com";

describe("getApproverByEmail", () => {
  beforeAll(async () => {
    await prisma.approver.upsert({
      where: { email },
      update: {},
      create: { email, name: "Test Approver", doaLevel: 2 },
    });
  });

  afterAll(async () => {
    await prisma.approver.delete({ where: { email } });
    await prisma.$disconnect();
  });

  it("returns the approver when the email matches a seeded row", async () => {
    const approver = await getApproverByEmail(email);
    expect(approver?.email).toBe(email);
    expect(approver?.doaLevel).toBe(2);
  });

  it("returns null when no approver matches", async () => {
    const approver = await getApproverByEmail("nobody@example.com");
    expect(approver).toBeNull();
  });
});
