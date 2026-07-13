import { prisma } from "./prisma";

export function getAuditorByEmail(email: string) {
  return prisma.auditor.findUnique({ where: { email } });
}
