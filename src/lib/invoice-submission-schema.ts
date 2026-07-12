import { z } from "zod";

const MAX_PDF_BYTES = 10 * 1024 * 1024;

export const invoiceSubmissionSchema = z.object({
  purchaseOrderId: z.string().min(1, "Select a purchase order"),
  invoiceNumber: z.string().min(1, "Invoice number is required"),
  quantityBilled: z.number().int().positive("Quantity must be a positive whole number"),
  unitPriceBilledCents: z.number().int().positive("Unit price must be a positive amount"),
  pdf: z
    .instanceof(File, { message: "Attach the invoice PDF" })
    .refine((file) => file.type === "application/pdf", "File must be a PDF")
    .refine((file) => file.size <= MAX_PDF_BYTES, "PDF must be 10MB or smaller"),
});

export type InvoiceSubmissionInput = z.infer<typeof invoiceSubmissionSchema>;
