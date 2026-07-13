import { prisma } from "./prisma";

export function getApproverByEmail(email: string) {
  return prisma.approver.findUnique({ where: { email } });
}

/** Approvers holding exactly `doaLevel` — the responsible signers for that band. */
export function getApproversByDoaLevel(doaLevel: number) {
  return prisma.approver.findMany({ where: { doaLevel } });
}
