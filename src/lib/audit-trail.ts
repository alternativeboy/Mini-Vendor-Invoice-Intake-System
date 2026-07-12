import { prisma } from "./prisma";

export function listAuditEvents() {
  return prisma.auditEvent.findMany({
    orderBy: { createdAt: "desc" },
  });
}
