import { PrismaClient } from "@prisma/client";
import { appendAuditEvent } from "../src/lib/audit-events";
import { invoiceAmountCents, requiredApprovalLevels } from "../src/lib/doa-rules";
import { approveInvoice } from "../src/lib/invoice-decisions";
import { matchInvoice } from "../src/lib/three-way-match";

const prisma = new PrismaClient();

// A tiny placeholder PDF so seeded invoices satisfy the required `pdfData`
// column — real submissions carry the uploaded file; the demo data doesn't
// need a genuine document, only valid bytes.
const SEED_INVOICE_PDF = Buffer.from("%PDF-1.4\n% Meridian AP seed invoice\n%%EOF\n");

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

// Sample invoices for the Vendor's dashboard (`/invoices`). Each is billed
// against a seeded PO so the 3-Way Match produces a realistic spread of
// outcomes: clean matches that flow into the Approval Chain, a price and a
// quantity Exception, and higher-DOA invoices that sit mid-chain. `approvals`
// lists the Approvers who sequentially sign off *after* the invoice enters the
// chain, keyed to the seeded Approver emails.
const sampleInvoices = [
  // $8,800 — matches PO-8790 exactly; sits in the Level 1 queue, unapproved.
  {
    invoiceNumber: "INV-2201",
    poNumber: "PO-8790",
    quantityBilled: 2000,
    unitPriceBilledCents: 440,
    daysAgo: 5,
    approvals: [] as string[],
  },
  // $3,120 — matches PO-8754; Level 1 sign-off takes it all the way to approved.
  {
    invoiceNumber: "INV-2202",
    poNumber: "PO-8754",
    quantityBilled: 260,
    unitPriceBilledCents: 1200,
    daysAgo: 4,
    approvals: ["jordan.lee@meridian-ap.example"],
  },
  // Price Exception — billed unit price ($27.40) is ~10% over PO-8821's $24.90.
  {
    invoiceNumber: "INV-2203",
    poNumber: "PO-8821",
    quantityBilled: 480,
    unitPriceBilledCents: 2740,
    daysAgo: 3,
    approvals: [],
  },
  // Quantity Exception — 300 billed vs 260 received on PO-8754 (~15% over GR).
  {
    invoiceNumber: "INV-2204",
    poNumber: "PO-8754",
    quantityBilled: 300,
    unitPriceBilledCents: 1200,
    daysAgo: 2,
    approvals: [],
  },
  // $75,000 — matches PO-9310; lands in the Level 2 (Finance Director) queue.
  {
    invoiceNumber: "INV-2205",
    poNumber: "PO-9310",
    quantityBilled: 3,
    unitPriceBilledCents: 2_500_000,
    daysAgo: 1,
    approvals: [],
  },
  // $650,000 — matches PO-9455; two-level chain (L2 then L3). Level 2 has signed
  // off, so it's still in_approval awaiting the CFO's final sign-off.
  {
    invoiceNumber: "INV-2206",
    poNumber: "PO-9455",
    quantityBilled: 1,
    unitPriceBilledCents: 65_000_000,
    daysAgo: 0,
    approvals: ["priya.nair@meridian-ap.example"],
  },
];

// Replays the real submission + approval flow (3-Way Match, chain routing,
// sign-offs) for each sample invoice so its Audit Trail is a valid Hash Chain
// the Auditor can verify — rather than writing invoice rows with no history.
// Guarded by a count check: the Audit Trail is append-only (DB trigger), so
// re-running the seed appends rather than replacing, and duplicate invoices
// would pile up. Seed sample invoices only on a DB that has none yet.
async function seedSampleInvoices(vendorId: string, vendorEmail: string) {
  const existing = await prisma.invoice.count();
  if (existing > 0) {
    console.log(`Sample invoices skipped — ${existing} invoice(s) already present.`);
    return;
  }

  const purchaseOrders = await prisma.purchaseOrder.findMany({ include: { goodsReceipt: true } });
  const poByNumber = new Map(purchaseOrders.map((po) => [po.poNumber, po]));
  const now = Date.now();

  for (const spec of sampleInvoices) {
    const po = poByNumber.get(spec.poNumber);
    if (!po) continue;

    const submittedAt = new Date(now - spec.daysAgo * 24 * 60 * 60 * 1000);

    await prisma.$transaction(
      async (tx) => {
        const invoice = await tx.invoice.create({
          data: {
            invoiceNumber: spec.invoiceNumber,
            vendorId,
            purchaseOrderId: po.id,
            quantityBilled: spec.quantityBilled,
            unitPriceBilledCents: spec.unitPriceBilledCents,
            pdfFilename: `${spec.invoiceNumber}.pdf`,
            pdfData: SEED_INVOICE_PDF,
            status: "submitted",
            submittedAt,
          },
        });

        await appendAuditEvent(tx, {
          eventType: "submitted",
          actor: `vendor:${vendorEmail}`,
          entityType: "invoice",
          entityId: invoice.id,
          before: null,
          after: {
            status: invoice.status,
            invoiceNumber: invoice.invoiceNumber,
            purchaseOrderId: invoice.purchaseOrderId,
            quantityBilled: invoice.quantityBilled,
            unitPriceBilledCents: invoice.unitPriceBilledCents,
          },
        });

        const match = po.goodsReceipt
          ? matchInvoice({
              quantityBilled: invoice.quantityBilled,
              unitPriceBilledCents: invoice.unitPriceBilledCents,
              quantityReceived: po.goodsReceipt.quantityReceived,
              unitPriceOrderedCents: po.unitPriceCents,
            })
          : { outcome: "exception" as const, reason: "No goods receipt on file yet for this PO" };

        const matched = await tx.invoice.update({
          where: { id: invoice.id },
          data: { status: match.outcome, exceptionReason: match.reason },
        });

        await appendAuditEvent(tx, {
          eventType: match.outcome,
          actor: "system:3-way-match",
          entityType: "invoice",
          entityId: invoice.id,
          before: { status: invoice.status },
          after: { status: matched.status, reason: matched.exceptionReason },
        });

        if (match.outcome !== "matched") return;

        await tx.invoice.update({ where: { id: invoice.id }, data: { status: "in_approval" } });
        await appendAuditEvent(tx, {
          eventType: "in_approval",
          actor: "system:approval-routing",
          entityType: "invoice",
          entityId: invoice.id,
          before: { status: matched.status },
          after: { status: "in_approval" },
        });

        const chain = requiredApprovalLevels(invoiceAmountCents(invoice), approvalRules);
        for (const approverEmail of spec.approvals) {
          await approveInvoice(tx, invoice.id, approverEmail, chain);
        }
      },
      { isolationLevel: "Serializable" },
    );
  }

  console.log(`Seeded ${sampleInvoices.length} sample invoices.`);
}

async function main() {
  const vendor = await prisma.vendor.upsert({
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

  await seedSampleInvoices(vendor.id, vendor.email);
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
