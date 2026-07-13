import { afterAll, describe, expect, it } from "vitest";
import { withSerializableRetry } from "../audit-events";
import { getEscalationTarget, recordEscalation } from "../escalation";
import { prisma } from "../prisma";

const suffix = `${Date.now()}-${Math.random().toString(36).slice(2)}`;

async function createInvoiceFixture(
  status: "exception" | "in_approval",
  unitPriceBilledCents = 1000,
) {
  const unique = `${status}-${Math.random().toString(36).slice(2)}`;
  const vendor = await prisma.vendor.create({
    data: { email: `${unique}-esc-${suffix}@example.com`, name: "Test Vendor", company: "Test Co" },
  });
  const purchaseOrder = await prisma.purchaseOrder.create({
    data: { poNumber: `PO-ESC-${unique}`, item: "Widget", quantity: 1, unitPriceCents: unitPriceBilledCents },
  });
  return prisma.invoice.create({
    data: {
      invoiceNumber: `INV-ESC-${unique}`,
      vendorId: vendor.id,
      purchaseOrderId: purchaseOrder.id,
      quantityBilled: 1,
      unitPriceBilledCents,
      pdfFilename: "test.pdf",
      pdfData: Buffer.from("test"),
      status,
      exceptionReason: status === "exception" ? "Qty billed exceeds GR by 20.0%" : null,
    },
  });
}

const TARGET = {
  level: 2,
  roleName: "Finance Director",
  approverEmail: "priya.nair@meridian-ap.example",
  approverName: "Priya Nair",
};

describe("recordEscalation", () => {
  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("flags the Exception as escalated without changing its status or clearing it", async () => {
    const invoice = await createInvoiceFixture("exception");

    const updated = await withSerializableRetry((tx) =>
      recordEscalation(tx, invoice.id, "elena.rodriguez@meridian-ap.example", TARGET),
    );

    // Status is untouched — Escalation only routes attention (CONTEXT.md).
    expect(updated.status).toBe("exception");
    expect(updated.exceptionReason).toBe(invoice.exceptionReason);
    expect(updated.escalatedAt).not.toBeNull();
  });

  it("records a distinct `escalated` Audit Event naming the target Approver, not an override", async () => {
    const invoice = await createInvoiceFixture("exception");

    await withSerializableRetry((tx) =>
      recordEscalation(tx, invoice.id, "elena.rodriguez@meridian-ap.example", TARGET),
    );

    const event = await prisma.auditEvent.findFirst({
      where: { entityId: invoice.id, eventType: "escalated" },
    });
    expect(event?.actor).toBe("ap-clerk:elena.rodriguez@meridian-ap.example");
    // The Exception is still open in the recorded snapshot — escalation
    // neither approves, rejects, nor overrides.
    expect(event?.after).toMatchObject({ status: "exception", escalatedToLevel: 2 });

    const overrideEvent = await prisma.auditEvent.findFirst({
      where: { entityId: invoice.id, eventType: { in: ["override", "approved", "rejected"] } },
    });
    expect(overrideEvent).toBeNull();
  });

  it("refuses to escalate the same Exception twice", async () => {
    const invoice = await createInvoiceFixture("exception");

    await withSerializableRetry((tx) =>
      recordEscalation(tx, invoice.id, "elena.rodriguez@meridian-ap.example", TARGET),
    );

    await expect(
      withSerializableRetry((tx) =>
        recordEscalation(tx, invoice.id, "elena.rodriguez@meridian-ap.example", TARGET),
      ),
    ).rejects.toThrow(/already been escalated/i);
  });

  it("refuses to escalate an Invoice that is not an open Exception", async () => {
    const invoice = await createInvoiceFixture("in_approval");

    await expect(
      withSerializableRetry((tx) =>
        recordEscalation(tx, invoice.id, "elena.rodriguez@meridian-ap.example", TARGET),
      ),
    ).rejects.toThrow(/exception/i);
  });
});

describe("getEscalationTarget", () => {
  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("resolves the responsible Approver from the amount's DOA band", async () => {
    // $650,000 -> the top (CFO / L3) band.
    const target = await getEscalationTarget(65_000_000);
    expect(target.level).toBe(3);
    expect(target.roleName).toBe("CFO");
    expect(target.approverEmail).toBe("sam.okafor@meridian-ap.example");
  });
});
