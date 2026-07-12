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

  it("approveInvoice moves an in_approval Invoice to approved and records an Audit Event", async () => {
    const invoice = await createInvoiceFixture("in_approval");

    const updated = await withSerializableRetry((tx) =>
      approveInvoice(tx, invoice.id, "priya.nair@meridian-ap.example"),
    );

    expect(updated.status).toBe("approved");

    const event = await prisma.auditEvent.findFirst({
      where: { entityId: invoice.id, eventType: "approved" },
    });
    expect(event?.actor).toBe("approver:priya.nair@meridian-ap.example");
  });

  it("rejectInvoice moves an in_approval Invoice to rejected and records an Audit Event", async () => {
    const invoice = await createInvoiceFixture("in_approval");

    const updated = await withSerializableRetry((tx) =>
      rejectInvoice(tx, invoice.id, "priya.nair@meridian-ap.example"),
    );

    expect(updated.status).toBe("rejected");

    const event = await prisma.auditEvent.findFirst({
      where: { entityId: invoice.id, eventType: "rejected" },
    });
    expect(event?.actor).toBe("approver:priya.nair@meridian-ap.example");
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
