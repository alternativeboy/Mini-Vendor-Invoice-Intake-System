import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const purchaseOrders = [
  {
    poNumber: "PO-8821",
    item: "Industrial bearings",
    quantity: 500,
    unitPriceCents: 2490,
    quantityReceived: 480,
  },
  {
    poNumber: "PO-8790",
    item: "Steel conduit",
    quantity: 2000,
    unitPriceCents: 440,
    quantityReceived: 2000,
  },
  {
    poNumber: "PO-8754",
    item: "Safety gloves (case of 12)",
    quantity: 260,
    unitPriceCents: 1200,
    quantityReceived: 260,
  },
];

async function main() {
  await prisma.vendor.upsert({
    where: { email: "maria.santos@example.com" },
    update: {},
    create: {
      email: "maria.santos@example.com",
      name: "Maria Santos",
      company: "Apex Industrial Supply",
    },
  });

  for (const po of purchaseOrders) {
    await prisma.purchaseOrder.upsert({
      where: { poNumber: po.poNumber },
      update: {},
      create: {
        poNumber: po.poNumber,
        item: po.item,
        quantity: po.quantity,
        unitPriceCents: po.unitPriceCents,
        goodsReceipt: {
          create: {
            quantityReceived: po.quantityReceived,
          },
        },
      },
    });
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
