import { prisma } from "./prisma";

export function listPurchaseOrders() {
  return prisma.purchaseOrder.findMany({
    include: { goodsReceipt: true },
    orderBy: { poNumber: "asc" },
  });
}
