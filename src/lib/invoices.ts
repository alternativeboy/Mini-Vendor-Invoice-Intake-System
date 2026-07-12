import { prisma } from "./prisma";

export function listVendorInvoices(vendorId: string) {
  return prisma.invoice.findMany({
    where: { vendorId },
    include: { purchaseOrder: true },
    orderBy: { submittedAt: "desc" },
  });
}
