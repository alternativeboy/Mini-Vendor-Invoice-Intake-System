import path from "node:path";
import { expect, test } from "@playwright/test";

const SEEDED_VENDOR_EMAIL = "maria.santos@example.com";
const DEPARTMENT_HEAD_EMAIL = "jordan.lee@meridian-ap.example"; // DOA Level 1
const FINANCE_DIRECTOR_EMAIL = "priya.nair@meridian-ap.example"; // DOA Level 2
const CFO_EMAIL = "sam.okafor@meridian-ap.example"; // DOA Level 3
const SAMPLE_PDF = path.join(__dirname, "fixtures", "sample-invoice.pdf");

async function login(page: import("@playwright/test").Page, email: string) {
  await page.goto("/login");
  await page.getByLabel("Email (dev login)").fill(email);
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page).not.toHaveURL(/\/login$/);
}

async function signOut(page: import("@playwright/test").Page) {
  await page.getByTestId("user-menu-trigger").click();
  await page.getByRole("button", { name: "Sign out" }).click();
  // Falls back to demo mode (Vendor) rather than /login — see
  // docs/adr/0005-demo-bypass-mode.md.
  await expect(page).toHaveURL(/\/invoices$/);
  // The redirect can land client-side slightly before the same response's
  // trailing Set-Cookie (clearing the session) is fully applied by the
  // browser — poll the actual cookie state (networkidle isn't reliable here,
  // since Next dev's HMR socket keeps the network "busy") so a subsequent
  // sign-in isn't racing a session cookie that hasn't cleared yet.
  await expect
    .poll(async () => {
      const cookies = await page.context().cookies();
      return cookies.some((cookie) => cookie.name === "authjs.session-token");
    })
    .toBe(false);
}

async function submitInvoice(
  page: import("@playwright/test").Page,
  {
    poLabel,
    invoiceNumber,
    quantityBilled,
    unitPrice,
  }: { poLabel: string; invoiceNumber: string; quantityBilled: string; unitPrice: string },
) {
  await login(page, SEEDED_VENDOR_EMAIL);
  await page.goto("/invoices/submit");
  await page.getByLabel("PO number").selectOption({ label: poLabel });
  await page.getByLabel("Invoice number").fill(invoiceNumber);
  await page.getByLabel("Quantity billed").fill(quantityBilled);
  await page.getByLabel("Unit price").fill(unitPrice);
  await page.getByLabel("Invoice PDF").setInputFiles(SAMPLE_PDF);
  await page.getByRole("button", { name: "Submit for matching" }).click();
  await expect(page).toHaveURL(/\/invoices$/);
  await signOut(page);
}

test("an Approver's queue is scoped to their DOA level, not every invoice", async ({ page }) => {
  const invoiceNumber = `E2E-DOA-${Date.now()}`;
  // 3 units at $25,000.00 exactly matches PO-9310 (3 @ $25,000.00) -> Level 2
  // (Finance Director), well above the $50,000 Level 1 (Department Head) cap.
  await submitInvoice(page, {
    poLabel: "PO-9310 — CNC machining center, 3 units",
    invoiceNumber,
    quantityBilled: "3",
    unitPrice: "25000.00",
  });

  await login(page, DEPARTMENT_HEAD_EMAIL);
  await expect(page).toHaveURL(/\/approvals$/);
  await expect(page.getByRole("row", { name: new RegExp(invoiceNumber) })).toHaveCount(0);
  await signOut(page);

  await login(page, CFO_EMAIL);
  await expect(page).toHaveURL(/\/approvals$/);
  await expect(page.getByRole("row", { name: new RegExp(invoiceNumber) })).toBeVisible();
});

test("an Approver can Approve a matched invoice, and the Vendor sees the terminal status", async ({
  page,
}) => {
  const invoiceNumber = `E2E-APPROVE-${Date.now()}`;
  // 500 vs 480 received on PO-8821's GR is within the 5% tolerance -> Matched
  // -> auto-routed to in_approval, well within Level 1 (Department Head).
  await submitInvoice(page, {
    poLabel: "PO-8821 — Industrial bearings, 500 units",
    invoiceNumber,
    quantityBilled: "500",
    unitPrice: "24.90",
  });

  await login(page, DEPARTMENT_HEAD_EMAIL);
  await expect(page).toHaveURL(/\/approvals$/);
  const row = page.getByRole("row", { name: new RegExp(invoiceNumber) });
  await expect(row).toBeVisible();
  await row.getByRole("button", { name: "Approve" }).click();
  await expect(page.getByRole("row", { name: new RegExp(invoiceNumber) })).toHaveCount(0);
  await signOut(page);

  await login(page, SEEDED_VENDOR_EMAIL);
  await expect(page).toHaveURL(/\/invoices$/);
  await expect(
    page.getByRole("row", { name: new RegExp(invoiceNumber) }).getByText("Approved"),
  ).toBeVisible();
});

test("an Approver can Override an Exception, moving it into the Approval Chain (not auto-approved)", async ({
  page,
}) => {
  const invoiceNumber = `E2E-OVERRIDE-${Date.now()}`;
  // 300 billed vs 260 received on PO-8754's GR is a 15.4% difference -> Exception.
  await submitInvoice(page, {
    poLabel: "PO-8754 — Safety gloves (case of 12), 260 units",
    invoiceNumber,
    quantityBilled: "300",
    unitPrice: "12.00",
  });

  await login(page, DEPARTMENT_HEAD_EMAIL);
  await expect(page).toHaveURL(/\/approvals$/);
  const row = page.getByRole("row", { name: new RegExp(invoiceNumber) });
  await expect(row).toBeVisible();
  await expect(row.getByText("Exception")).toBeVisible();
  await row.getByRole("button", { name: "Override" }).click();

  // Override moves it into in_approval — it does not itself approve/reject,
  // so the same row now offers Approve/Reject instead of disappearing.
  const overriddenRow = page.getByRole("row", { name: new RegExp(invoiceNumber) });
  await expect(overriddenRow).toBeVisible();
  await expect(overriddenRow.getByText("In approval")).toBeVisible();
  await expect(overriddenRow.getByRole("button", { name: "Approve" })).toBeVisible();
});

test("a >$500K invoice needs two sequential sign-offs (Finance Director, then CFO) to reach approved", async ({
  page,
}) => {
  const invoiceNumber = `E2E-MULTI-${Date.now()}`;
  // PO-9455 (1 unit @ $650,000) is the top DOA tier, so its chain is
  // [L2, L3] — a single approval must NOT be enough (ticket #5).
  await submitInvoice(page, {
    poLabel: "PO-9455 — Industrial robotic arm, 1 units",
    invoiceNumber,
    quantityBilled: "1",
    unitPrice: "650000.00",
  });

  // A Level-1 Department Head can't act on it at all — the first step is L2.
  await login(page, DEPARTMENT_HEAD_EMAIL);
  await expect(page).toHaveURL(/\/approvals$/);
  await expect(page.getByRole("row", { name: new RegExp(invoiceNumber) })).toHaveCount(0);
  await signOut(page);

  // Step 1: the Finance Director (L2) signs off. It stays in_approval and
  // climbs out of her queue (the next step needs L3).
  await login(page, FINANCE_DIRECTOR_EMAIL);
  const fdRow = page.getByRole("row", { name: new RegExp(invoiceNumber) });
  await expect(fdRow).toBeVisible();
  await expect(fdRow.getByText(/step 1 of 2/)).toBeVisible();
  await fdRow.getByRole("button", { name: "Approve" }).click();
  await expect(page.getByRole("row", { name: new RegExp(invoiceNumber) })).toHaveCount(0);
  await signOut(page);

  // Step 2: the CFO (L3) still sees it awaiting a second sign-off, not
  // approved, then completes the chain.
  await login(page, CFO_EMAIL);
  const cfoRow = page.getByRole("row", { name: new RegExp(invoiceNumber) });
  await expect(cfoRow).toBeVisible();
  await expect(cfoRow.getByText("In approval")).toBeVisible();
  await expect(cfoRow.getByText(/step 2 of 2/)).toBeVisible();
  await cfoRow.getByRole("button", { name: "Approve" }).click();
  await expect(page.getByRole("row", { name: new RegExp(invoiceNumber) })).toHaveCount(0);

  // The Audit Trail records each level's decision as its own distinct event.
  await page.goto("/audit");
  await expect(page.getByRole("row", { name: /level_approved/ }).first()).toBeVisible();
  await expect(page.getByRole("row", { name: /approved/ }).first()).toBeVisible();
  await signOut(page);

  await login(page, SEEDED_VENDOR_EMAIL);
  await expect(
    page.getByRole("row", { name: new RegExp(invoiceNumber) }).getByText("Approved"),
  ).toBeVisible();
});

test("a rejection at the first level of a multi-level chain is immediately terminal", async ({
  page,
}) => {
  const invoiceNumber = `E2E-MULTIREJECT-${Date.now()}`;
  await submitInvoice(page, {
    poLabel: "PO-9455 — Industrial robotic arm, 1 units",
    invoiceNumber,
    quantityBilled: "1",
    unitPrice: "650000.00",
  });

  await login(page, FINANCE_DIRECTOR_EMAIL);
  const fdRow = page.getByRole("row", { name: new RegExp(invoiceNumber) });
  await expect(fdRow).toBeVisible();
  await fdRow.getByRole("button", { name: "Reject" }).click();
  await expect(page.getByRole("row", { name: new RegExp(invoiceNumber) })).toHaveCount(0);
  await signOut(page);

  // The CFO never gets a say — the reject was terminal at level 1 of 2.
  await login(page, CFO_EMAIL);
  await expect(page.getByRole("row", { name: new RegExp(invoiceNumber) })).toHaveCount(0);
  await signOut(page);

  await login(page, SEEDED_VENDOR_EMAIL);
  await expect(
    page.getByRole("row", { name: new RegExp(invoiceNumber) }).getByText("Rejected"),
  ).toBeVisible();
});
