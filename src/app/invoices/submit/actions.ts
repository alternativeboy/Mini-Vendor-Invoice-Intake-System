"use server";

import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { appendAuditEvent, withSerializableRetry } from "@/lib/audit-events";
import { invoiceSubmissionSchema } from "@/lib/invoice-submission-schema";
import { prisma } from "@/lib/prisma";
import { matchInvoice } from "@/lib/three-way-match";
import { getVendorByEmail } from "@/lib/vendors";

export interface SubmitInvoiceState {
  error?: string;
}

export async function submitInvoiceAction(
  _prevState: SubmitInvoiceState,
  formData: FormData,
): Promise<SubmitInvoiceState> {
  const session = await auth();
  if (!session?.user?.email) {
    return { error: "You must be signed in to submit an invoice." };
  }

  const unitPriceDollars = Number(formData.get("unitPrice"));
  const parsed = invoiceSubmissionSchema.safeParse({
    purchaseOrderId: formData.get("purchaseOrderId"),
    invoiceNumber: formData.get("invoiceNumber"),
    quantityBilled: Number(formData.get("quantityBilled")),
    unitPriceBilledCents: Number.isFinite(unitPriceDollars)
      ? Math.round(unitPriceDollars * 100)
      : NaN,
    pdf: formData.get("pdf"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid submission" };
  }

  const vendor = await getVendorByEmail(session.user.email);
  if (!vendor) {
    return { error: "Vendor account not found." };
  }

  const { purchaseOrderId, invoiceNumber, quantityBilled, unitPriceBilledCents, pdf } =
    parsed.data;

  const purchaseOrder = await prisma.purchaseOrder.findUnique({
    where: { id: purchaseOrderId },
    include: { goodsReceipt: true },
  });
  if (!purchaseOrder) {
    return { error: "That purchase order no longer exists." };
  }

  const pdfBytes = Buffer.from(await pdf.arrayBuffer());

  // Creating the Invoice and recording its Audit Events must be
  // all-or-nothing — a process crash mid-way would otherwise leave an
  // Invoice with a partial audit trail, undermining the whole point of the
  // Hash Chain (see CONTEXT.md).
  await withSerializableRetry(async (tx) => {
    const invoice = await tx.invoice.create({
      data: {
        invoiceNumber,
        vendorId: vendor.id,
        purchaseOrderId,
        quantityBilled,
        unitPriceBilledCents,
        pdfFilename: pdf.name,
        pdfData: pdfBytes,
        status: "submitted",
      },
    });

    await appendAuditEvent(tx, {
      eventType: "submitted",
      actor: `vendor:${vendor.email}`,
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

    // 3-Way Match (ticket #3): runs synchronously on submission, comparing
    // the Invoice against the PO (price) and the Goods Receipt (quantity).
    // A PO with no Goods Receipt yet can't be 3-way matched at all — that's
    // a distinct case from "0 units received", which would otherwise read
    // as a full quantity exception rather than "nothing to match against".
    const match = purchaseOrder.goodsReceipt
      ? matchInvoice({
          quantityBilled: invoice.quantityBilled,
          unitPriceBilledCents: invoice.unitPriceBilledCents,
          quantityReceived: purchaseOrder.goodsReceipt.quantityReceived,
          unitPriceOrderedCents: purchaseOrder.unitPriceCents,
        })
      : { outcome: "exception" as const, reason: "No goods receipt on file yet for this PO" };

    const matchedInvoice = await tx.invoice.update({
      where: { id: invoice.id },
      data: { status: match.outcome, exceptionReason: match.reason },
    });

    await appendAuditEvent(tx, {
      eventType: match.outcome,
      actor: "system:3-way-match",
      entityType: "invoice",
      entityId: invoice.id,
      before: { status: invoice.status },
      after: { status: matchedInvoice.status, reason: matchedInvoice.exceptionReason },
    });

    // A matched Invoice enters the Approval Chain automatically (ticket #4;
    // PROJECT_BRIEF.md: "every invoice that passes the 3-way match... enters
    // the approval chain"). An exception only reaches in_approval later, via
    // an Approver's Override.
    if (match.outcome === "matched") {
      const enteredApproval = await tx.invoice.update({
        where: { id: invoice.id },
        data: { status: "in_approval" },
      });

      await appendAuditEvent(tx, {
        eventType: "in_approval",
        actor: "system:approval-routing",
        entityType: "invoice",
        entityId: invoice.id,
        before: { status: matchedInvoice.status },
        after: { status: enteredApproval.status },
      });
    }
  });

  redirect("/invoices");
}
