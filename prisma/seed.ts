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
  // Higher-value POs so a matched Invoice can land in the Finance Director
  // (Level 2) and CFO (Level 3) DOA bands, not just Department Head (Level
  // 1) — needed to demo/test that an Approver's queue is scoped by DOA
  // Level, not just "all open invoices".
  {
    poNumber: "PO-9310",
    item: "CNC machining center",
    quantity: 3,
    unitPriceCents: 2_500_000, // $25,000.00/unit -> $75,000 total (Level 2)
    quantityReceived: 3,
  },
  {
    poNumber: "PO-9455",
    item: "Industrial robotic arm",
    quantity: 1,
    unitPriceCents: 65_000_000, // $650,000.00/unit (Level 3)
    quantityReceived: 1,
  },
];

const approvers = [
  { email: "jordan.lee@meridian-ap.example", name: "Jordan Lee", doaLevel: 1 },
  { email: "priya.nair@meridian-ap.example", name: "Priya Nair", doaLevel: 2 },
  { email: "sam.okafor@meridian-ap.example", name: "Sam Okafor", doaLevel: 3 },
];

const approvalRules = [
  { level: 1, name: "Department Head", maxAmountCents: 5_000_000 }, // $50,000
  { level: 2, name: "Finance Director", maxAmountCents: 50_000_000 }, // $500,000
  { level: 3, name: "CFO", maxAmountCents: null },
];

// AP Clerk (ticket #6) — matches the "ap-clerk-elena" demo persona so the
// switcher and dev-login resolve to this real row.
const apClerks = [{ email: "elena.rodriguez@meridian-ap.example", name: "Elena Rodriguez" }];

// Auditor (ticket #7) — matches the "auditor-noah" demo persona.
const auditors = [{ email: "noah.williams@meridian-ap.example", name: "Noah Williams" }];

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

  for (const approver of approvers) {
    await prisma.approver.upsert({
      where: { email: approver.email },
      update: {},
      create: approver,
    });
  }

  for (const rule of approvalRules) {
    await prisma.approvalRule.upsert({
      where: { level: rule.level },
      update: {},
      create: rule,
    });
  }

  for (const apClerk of apClerks) {
    await prisma.apClerk.upsert({
      where: { email: apClerk.email },
      update: {},
      create: apClerk,
    });
  }

  for (const auditor of auditors) {
    await prisma.auditor.upsert({
      where: { email: auditor.email },
      update: {},
      create: auditor,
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
