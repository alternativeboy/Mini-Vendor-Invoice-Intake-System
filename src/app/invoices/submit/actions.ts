"use server";

import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { recordAuditEvent } from "@/lib/audit-events";
import { invoiceSubmissionSchema } from "@/lib/invoice-submission-schema";
import { prisma } from "@/lib/prisma";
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
  });
  if (!purchaseOrder) {
    return { error: "That purchase order no longer exists." };
  }

  const pdfBytes = Buffer.from(await pdf.arrayBuffer());

  const invoice = await prisma.invoice.create({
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

  await recordAuditEvent({
    eventType: "submitted",
    actor: `vendor:${vendor.email}`,
    entityType: "invoice",
    entityId: invoice.id,
    before: null,
    after: {
      status: "submitted",
      invoiceNumber,
      purchaseOrderId,
      quantityBilled,
      unitPriceBilledCents,
    },
  });

  redirect("/invoices");
}
