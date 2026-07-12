import { prisma } from "./prisma";

export function getApproverByEmail(email: string) {
  return prisma.approver.findUnique({ where: { email } });
}
