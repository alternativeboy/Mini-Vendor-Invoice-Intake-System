import { prisma } from "./prisma";

export function getApClerkByEmail(email: string) {
  return prisma.apClerk.findUnique({ where: { email } });
}
