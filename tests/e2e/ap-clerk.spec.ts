import path from "node:path";
import { expect, test } from "@playwright/test";

const SAMPLE_PDF = path.join(__dirname, "fixtures", "sample-invoice.pdf");

async function submitInvoice(
  page: import("@playwright/test").Page,
  {
    poLabel,
    invoiceNumber,
    quantityBilled,
    unitPrice,
  }: { poLabel: string; invoiceNumber: string; quantityBilled: string; unitPrice: string },
) {
  // Demo mode: the default persona is the Vendor, so no sign-in is needed.
  await page.goto("/invoices/submit");
  await page.getByLabel("PO number").selectOption({ label: poLabel });
  await page.getByLabel("Invoice number").fill(invoiceNumber);
  await page.getByLabel("Quantity billed").fill(quantityBilled);
  await page.getByLabel("Unit price").fill(unitPrice);
  await page.getByLabel("Invoice PDF").setInputFiles(SAMPLE_PDF);
  await page.getByRole("button", { name: "Submit for matching" }).click();
  await expect(page).toHaveURL(/\/invoices$/);
}

async function viewAsApClerk(page: import("@playwright/test").Page) {
  await page.getByTestId("user-menu-trigger").click();
  await page.getByText("Elena Rodriguez").click();
  await expect(page).toHaveURL(/\/ap-clerk$/);
}

test("an AP Clerk sees invoices across DOA bands and escalates an exception without clearing it", async ({
  page,
}) => {
  const suffix = Date.now();
  const exceptionInvoice = `E2E-APC-EXC-${suffix}`;
  const topBandInvoice = `E2E-APC-TOPBAND-${suffix}`;

  // A low-band exception ($3,600 -> Department Head)...
  await submitInvoice(page, {
    poLabel: "PO-8754 — Safety gloves (case of 12), 260 units",
    invoiceNumber: exceptionInvoice,
    quantityBilled: "300",
    unitPrice: "12.00",
  });
  // ...and a top-band invoice ($650,000 -> CFO), to prove the monitor isn't
  // scoped by amount.
  await submitInvoice(page, {
    poLabel: "PO-9455 — Industrial robotic arm, 1 units",
    invoiceNumber: topBandInvoice,
    quantityBilled: "1",
    unitPrice: "650000.00",
  });

  await viewAsApClerk(page);

  const excRow = page.getByRole("row", { name: new RegExp(exceptionInvoice) });
  const cfoRow = page.getByRole("row", { name: new RegExp(topBandInvoice) });
  await expect(excRow.getByText("Department Head")).toBeVisible();
  await expect(cfoRow.getByText("CFO", { exact: true })).toBeVisible();

  // Escalate the exception.
  await excRow.getByRole("button", { name: "Escalate" }).click();

  // Status is unchanged (still Exception) and the exception is NOT cleared —
  // it's only flagged as escalated to the responsible band.
  const escalatedRow = page.getByRole("row", { name: new RegExp(exceptionInvoice) });
  await expect(escalatedRow.getByText("Exception")).toBeVisible();
  await expect(escalatedRow.getByText(/Escalated → Department Head/)).toBeVisible();
  await expect(escalatedRow.getByRole("button", { name: "Escalate" })).toHaveCount(0);

  // The escalation is its own distinct Audit Event.
  await page.goto("/audit");
  const auditRow = page.getByRole("row", { name: /escalated/ }).first();
  await expect(auditRow).toBeVisible();
  await expect(auditRow.getByText(/ap-clerk:elena/)).toBeVisible();
});

test("an AP Clerk cannot reach the Approver queue (no Approve/Reject/Override surface)", async ({
  page,
}) => {
  await page.goto("/invoices");
  await viewAsApClerk(page);

  // Server-side role routing bounces the AP Clerk off the approver-only page.
  await page.goto("/approvals");
  await expect(page).toHaveURL(/\/ap-clerk$/);
});
