import { afterAll, describe, expect, it } from "vitest";
import { withSerializableRetry } from "../audit-events";
import {
  approveInvoice,
  overrideInvoiceException,
  rejectInvoice,
} from "../invoice-decisions";
import { prisma } from "../prisma";

const suffix = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
const vendorEmail = `invoice-decisions-vendor-${suffix}@example.com`;
const poNumber = `PO-TEST-${suffix}`;

async function createInvoiceFixture(status: "in_approval" | "exception") {
  const unique = `${status}-${Math.random().toString(36).slice(2)}`;
  const vendor = await prisma.vendor.create({
    data: { email: `${unique}-${vendorEmail}`, name: "Test Vendor", company: "Test Co" },
  });
  const purchaseOrder = await prisma.purchaseOrder.create({
    data: { poNumber: `${poNumber}-${unique}`, item: "Widget", quantity: 10, unitPriceCents: 1000 },
  });
  const invoice = await prisma.invoice.create({
    data: {
      invoiceNumber: `INV-${unique}-${suffix}`,
      vendorId: vendor.id,
      purchaseOrderId: purchaseOrder.id,
      quantityBilled: 10,
      unitPriceBilledCents: 1000,
      pdfFilename: "test.pdf",
      pdfData: Buffer.from("test"),
      status,
      exceptionReason: status === "exception" ? "Qty billed exceeds GR by 20.0%" : null,
    },
  });
  return invoice;
}

describe("invoice-decisions", () => {
  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("a single-level (low-tier) approval reaches `approved` and records an `approved` event", async () => {
    const invoice = await createInvoiceFixture("in_approval");

    const updated = await withSerializableRetry((tx) =>
      approveInvoice(tx, invoice.id, "priya.nair@meridian-ap.example", [1]),
    );

    expect(updated.status).toBe("approved");
    expect(updated.approvalsCompleted).toBe(1);

    const event = await prisma.auditEvent.findFirst({
      where: { entityId: invoice.id, eventType: "approved" },
    });
    expect(event?.actor).toBe("approver:priya.nair@meridian-ap.example");
  });

  it("a first sign-off on a two-level chain stays `in_approval` and records a distinct `level_approved` event", async () => {
    const invoice = await createInvoiceFixture("in_approval");

    const afterFirst = await withSerializableRetry((tx) =>
      approveInvoice(tx, invoice.id, "priya.nair@meridian-ap.example", [2, 3]),
    );

    expect(afterFirst.status).toBe("in_approval");
    expect(afterFirst.approvalsCompleted).toBe(1);

    const levelEvent = await prisma.auditEvent.findFirst({
      where: { entityId: invoice.id, eventType: "level_approved" },
    });
    expect(levelEvent?.actor).toBe("approver:priya.nair@meridian-ap.example");
    expect(levelEvent?.after).toMatchObject({ status: "in_approval", level: 2 });

    // The intermediate sign-off must NOT already report the Invoice approved.
    const approvedEvent = await prisma.auditEvent.findFirst({
      where: { entityId: invoice.id, eventType: "approved" },
    });
    expect(approvedEvent).toBeNull();
  });

  it("the final sign-off on a two-level chain reaches `approved`", async () => {
    const invoice = await createInvoiceFixture("in_approval");

    await withSerializableRetry((tx) =>
      approveInvoice(tx, invoice.id, "priya.nair@meridian-ap.example", [2, 3]),
    );
    const afterSecond = await withSerializableRetry((tx) =>
      approveInvoice(tx, invoice.id, "sam.okafor@meridian-ap.example", [2, 3]),
    );

    expect(afterSecond.status).toBe("approved");
    expect(afterSecond.approvalsCompleted).toBe(2);

    const finalEvent = await prisma.auditEvent.findFirst({
      where: { entityId: invoice.id, eventType: "approved" },
    });
    expect(finalEvent?.actor).toBe("approver:sam.okafor@meridian-ap.example");
    expect(finalEvent?.after).toMatchObject({ status: "approved", level: 3 });
  });

  it("a rejection at the first level of a chain is immediately terminal, skipping later levels", async () => {
    const invoice = await createInvoiceFixture("in_approval");

    const updated = await withSerializableRetry((tx) =>
      rejectInvoice(tx, invoice.id, "priya.nair@meridian-ap.example", [2, 3]),
    );

    expect(updated.status).toBe("rejected");
    // No later-level approval is consulted; approvalsCompleted never advances.
    expect(updated.approvalsCompleted).toBe(0);

    const event = await prisma.auditEvent.findFirst({
      where: { entityId: invoice.id, eventType: "rejected" },
    });
    expect(event?.actor).toBe("approver:priya.nair@meridian-ap.example");
  });

  it("refuses to re-decide an Invoice that already left in_approval (guards against a stale retry)", async () => {
    const invoice = await createInvoiceFixture("in_approval");

    await withSerializableRetry((tx) =>
      approveInvoice(tx, invoice.id, "priya.nair@meridian-ap.example", [1]),
    );

    // The row is now `approved`; a second sign-off must not advance anything.
    await expect(
      withSerializableRetry((tx) =>
        approveInvoice(tx, invoice.id, "sam.okafor@meridian-ap.example", [1]),
      ),
    ).rejects.toThrow(/no longer awaiting approval/i);
  });

  it("overrideInvoiceException moves an exception Invoice to in_approval as its own distinct event", async () => {
    const invoice = await createInvoiceFixture("exception");

    const updated = await withSerializableRetry((tx) =>
      overrideInvoiceException(tx, invoice, "sam.okafor@meridian-ap.example"),
    );

    expect(updated.status).toBe("in_approval");

    const event = await prisma.auditEvent.findFirst({
      where: { entityId: invoice.id, eventType: "override" },
    });
    expect(event?.actor).toBe("approver:sam.okafor@meridian-ap.example");
    expect(event?.before).toEqual({ status: "exception", reason: invoice.exceptionReason });

    // Override is distinct from the eventual approve/reject decision (ADR-0001)
    // — it must not, by itself, also record an approved/rejected event.
    const decisionEvent = await prisma.auditEvent.findFirst({
      where: { entityId: invoice.id, eventType: { in: ["approved", "rejected"] } },
    });
    expect(decisionEvent).toBeNull();
  });
});
