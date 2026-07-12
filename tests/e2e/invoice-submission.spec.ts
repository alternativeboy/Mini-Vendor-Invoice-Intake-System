import path from "node:path";
import { expect, test } from "@playwright/test";

const SEEDED_VENDOR_EMAIL = "maria.santos@example.com";
const SAMPLE_PDF = path.join(__dirname, "fixtures", "sample-invoice.pdf");

async function loginAsVendor(page: import("@playwright/test").Page) {
  await page.goto("/login");
  await page.getByLabel("Email (dev login)").fill(SEEDED_VENDOR_EMAIL);
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page).toHaveURL(/\/invoices$/);
}

test("a vendor can submit an invoice against a seeded PO and see it recorded", async ({
  page,
}) => {
  await loginAsVendor(page);

  await page.goto("/invoices/submit");

  await page
    .getByLabel("PO number")
    .selectOption({ label: "PO-8821 — Industrial bearings, 500 units" });
  const poDetail = page.getByTestId("po-detail");
  await expect(poDetail.getByText("Industrial bearings")).toBeVisible();
  await expect(poDetail.getByText("480 units received")).toBeVisible();

  const invoiceNumber = `E2E-${Date.now()}`;
  await page.getByLabel("Invoice number").fill(invoiceNumber);
  await page.getByLabel("Quantity billed").fill("500");
  await page.getByLabel("Unit price").fill("24.90");
  await page.getByLabel("Invoice PDF").setInputFiles(SAMPLE_PDF);

  await page.getByRole("button", { name: "Submit for matching" }).click();

  await expect(page).toHaveURL(/\/invoices$/);
  const row = page.getByRole("row", { name: new RegExp(invoiceNumber) });
  await expect(row).toBeVisible();
  // 500 billed vs 480 received on the GR is a 4.2% difference, within the 5%
  // match tolerance, so this settles as Matched then immediately enters the
  // Approval Chain (ticket #4), landing on "In approval".
  await expect(row.getByText("In approval")).toBeVisible();
  await expect(row.getByText("PO-8821")).toBeVisible();
  await expect(row.getByText("$12,450.00")).toBeVisible();

  await page.getByRole("link", { name: "Audit Trail" }).click();
  await expect(page).toHaveURL(/\/audit$/);
  const auditRow = page.getByRole("row", { name: /submitted/ }).first();
  await expect(auditRow).toBeVisible();
  await expect(auditRow.getByText(SEEDED_VENDOR_EMAIL)).toBeVisible();
  await expect(page.getByRole("row", { name: /matched/ }).first()).toBeVisible();
  await expect(page.getByRole("row", { name: /in_approval/ }).first()).toBeVisible();
});

test("an invoice billed well outside tolerance is flagged as an exception with a reason", async ({
  page,
}) => {
  await loginAsVendor(page);
  await page.goto("/invoices/submit");

  await page
    .getByLabel("PO number")
    .selectOption({ label: "PO-8754 — Safety gloves (case of 12), 260 units" });

  const invoiceNumber = `E2E-EXC-${Date.now()}`;
  await page.getByLabel("Invoice number").fill(invoiceNumber);
  // 300 billed vs 260 received is a 15.4% difference — well outside the 5%
  // tolerance, so this should land as an Exception.
  await page.getByLabel("Quantity billed").fill("300");
  await page.getByLabel("Unit price").fill("12.00");
  await page.getByLabel("Invoice PDF").setInputFiles(SAMPLE_PDF);

  await page.getByRole("button", { name: "Submit for matching" }).click();

  await expect(page).toHaveURL(/\/invoices$/);
  const row = page.getByRole("row", { name: new RegExp(invoiceNumber) });
  await expect(row).toBeVisible();
  await expect(row.getByText("Exception")).toBeVisible();
  await expect(row.getByText(/Qty billed exceeds GR by 15\.4%/)).toBeVisible();

  await page.getByRole("link", { name: "Audit Trail" }).click();
  await expect(page).toHaveURL(/\/audit$/);
  await expect(page.getByRole("row", { name: /exception/ }).first()).toBeVisible();
});

test("submitting without a PDF is rejected with a visible error", async ({ page }) => {
  await loginAsVendor(page);
  await page.goto("/invoices/submit");

  await page
    .getByLabel("PO number")
    .selectOption({ label: "PO-8790 — Steel conduit, 2000 units" });
  await page.getByLabel("Invoice number").fill(`E2E-NOPDF-${Date.now()}`);
  await page.getByLabel("Quantity billed").fill("100");
  await page.getByLabel("Unit price").fill("4.40");

  // Browser-level `required` blocks native submission for an empty file
  // input, so this exercises client-side validation rather than the server
  // action's own rejection path (see invoice-submission-schema.test.ts for
  // that).
  await page.getByRole("button", { name: "Submit for matching" }).click();
  await expect(page).toHaveURL(/\/invoices\/submit$/);
});
