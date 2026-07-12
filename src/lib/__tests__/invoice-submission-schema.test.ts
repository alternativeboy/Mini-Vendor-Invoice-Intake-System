import { describe, expect, it } from "vitest";
import { invoiceSubmissionSchema } from "../invoice-submission-schema";

function pdfFile(bytes = 100) {
  return new File([new Uint8Array(bytes)], "invoice.pdf", { type: "application/pdf" });
}

function validInput(overrides: Record<string, unknown> = {}) {
  return {
    purchaseOrderId: "po_123",
    invoiceNumber: "AIS-2026-0714",
    quantityBilled: 500,
    unitPriceBilledCents: 2490,
    pdf: pdfFile(),
    ...overrides,
  };
}

describe("invoiceSubmissionSchema", () => {
  it("accepts a fully valid submission", () => {
    const result = invoiceSubmissionSchema.safeParse(validInput());
    expect(result.success).toBe(true);
  });

  it("rejects a missing purchaseOrderId", () => {
    const result = invoiceSubmissionSchema.safeParse(validInput({ purchaseOrderId: "" }));
    expect(result.success).toBe(false);
  });

  it("rejects a missing invoice number", () => {
    const result = invoiceSubmissionSchema.safeParse(validInput({ invoiceNumber: "" }));
    expect(result.success).toBe(false);
  });

  it("rejects a zero or negative quantity", () => {
    expect(invoiceSubmissionSchema.safeParse(validInput({ quantityBilled: 0 })).success).toBe(
      false,
    );
    expect(invoiceSubmissionSchema.safeParse(validInput({ quantityBilled: -5 })).success).toBe(
      false,
    );
  });

  it("rejects a non-integer quantity", () => {
    const result = invoiceSubmissionSchema.safeParse(validInput({ quantityBilled: 1.5 }));
    expect(result.success).toBe(false);
  });

  it("rejects a zero or negative unit price", () => {
    const result = invoiceSubmissionSchema.safeParse(validInput({ unitPriceBilledCents: 0 }));
    expect(result.success).toBe(false);
  });

  it("rejects a non-PDF file", () => {
    const notPdf = new File([new Uint8Array(10)], "invoice.png", { type: "image/png" });
    const result = invoiceSubmissionSchema.safeParse(validInput({ pdf: notPdf }));
    expect(result.success).toBe(false);
  });

  it("rejects a PDF over 10MB", () => {
    const tooBig = pdfFile(10 * 1024 * 1024 + 1);
    const result = invoiceSubmissionSchema.safeParse(validInput({ pdf: tooBig }));
    expect(result.success).toBe(false);
  });

  it("rejects a missing PDF", () => {
    const result = invoiceSubmissionSchema.safeParse(validInput({ pdf: undefined }));
    expect(result.success).toBe(false);
  });
});
