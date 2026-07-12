import { prisma } from "./prisma";

export function listApprovalRules() {
  return prisma.approvalRule.findMany({ orderBy: { level: "asc" } });
}
