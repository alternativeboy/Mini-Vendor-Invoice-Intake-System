import { prisma } from "./prisma";

export function getVendorByEmail(email: string) {
  return prisma.vendor.findUnique({ where: { email } });
}
