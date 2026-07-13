import path from "node:path";
import { expect, test } from "@playwright/test";

const SAMPLE_PDF = path.join(__dirname, "fixtures", "sample-invoice.pdf");

async function submitInvoice(page: import("@playwright/test").Page, invoiceNumber: string) {
  // Demo mode: the default persona is the Vendor, so no sign-in is needed.
  await page.goto("/invoices/submit");
  await page
    .getByLabel("PO number")
    .selectOption({ label: "PO-8821 — Industrial bearings, 500 units" });
  await page.getByLabel("Invoice number").fill(invoiceNumber);
  await page.getByLabel("Quantity billed").fill("500");
  await page.getByLabel("Unit price").fill("24.90");
  await page.getByLabel("Invoice PDF").setInputFiles(SAMPLE_PDF);
  await page.getByRole("button", { name: "Submit for matching" }).click();
  await expect(page).toHaveURL(/\/invoices$/);
}

async function viewAsAuditor(page: import("@playwright/test").Page) {
  await page.getByTestId("user-menu-trigger").click();
  await page.getByText("Noah Williams").click();
  await expect(page).toHaveURL(/\/audit$/);
}

test("an Auditor can search, inspect event detail, and re-verify the hash chain", async ({
  page,
}) => {
  const invoiceNumber = `E2E-AUD-${Date.now()}`;
  await submitInvoice(page, invoiceNumber);

  await viewAsAuditor(page);

  // The chain verifies on load.
  await expect(page.getByText("Hash chain intact")).toBeVisible();

  // Search narrows the trail to this invoice's events (submitted/matched/…).
  await page.getByPlaceholder(/Search invoice/).fill(invoiceNumber);
  const submittedRow = page
    .getByRole("row", { name: new RegExp(invoiceNumber) })
    .filter({ hasText: "submitted" });
  await expect(submittedRow).toBeVisible();

  // Per-event detail shows the hash + previous hash + before/after.
  await submittedRow.getByRole("button", { name: "View" }).click();
  await expect(page.getByText("Previous hash")).toBeVisible();
  await expect(page.getByText("After", { exact: true })).toBeVisible();

  // Re-verify walks the whole chain and still reports intact.
  await page.getByTestId("reverify-button").click();
  await expect(page.getByText("Hash chain intact")).toBeVisible();

  // Filtering by event type hides non-matching events for this invoice.
  await page.getByLabel("Filter by event type").selectOption("in_approval");
  await expect(page.getByRole("row", { name: new RegExp(invoiceNumber) }).first()).toBeVisible();
  await expect(page.getByRole("row", { name: /submitted/ })).toHaveCount(0);
});

test("an Auditor has no write access — redirected off every write surface", async ({ page }) => {
  await page.goto("/invoices");
  await viewAsAuditor(page);

  for (const writeSurface of ["/invoices", "/invoices/submit", "/approvals", "/ap-clerk"]) {
    await page.goto(writeSurface);
    await expect(page).toHaveURL(/\/audit$/);
  }
});
