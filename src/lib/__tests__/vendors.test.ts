import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "../prisma";
import { getVendorByEmail } from "../vendors";

const email = "vendor-lookup-test@example.com";

describe("getVendorByEmail", () => {
  beforeAll(async () => {
    await prisma.vendor.upsert({
      where: { email },
      update: {},
      create: { email, name: "Test Vendor", company: "Test Co" },
    });
  });

  afterAll(async () => {
    await prisma.vendor.delete({ where: { email } });
    await prisma.$disconnect();
  });

  it("returns the vendor when the email matches a seeded row", async () => {
    const vendor = await getVendorByEmail(email);
    expect(vendor?.email).toBe(email);
    expect(vendor?.name).toBe("Test Vendor");
  });

  it("returns null when no vendor matches", async () => {
    const vendor = await getVendorByEmail("nobody@example.com");
    expect(vendor).toBeNull();
  });
});
