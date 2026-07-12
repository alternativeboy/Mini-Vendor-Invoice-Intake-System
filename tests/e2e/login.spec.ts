import { expect, test } from "@playwright/test";

const SEEDED_VENDOR_EMAIL = "maria.santos@example.com";
const APPROVER_EMAIL = "jordan.lee@meridian-ap.example";

test("demo bypass mode: visiting the app with no ?auth=true lands on the demo Vendor's invoices, no sign-in needed", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/invoices$/);
  await expect(page.getByRole("heading", { name: "My Invoices" })).toBeVisible();
  await expect(page.getByText("Maria Santos")).toBeVisible();
});

test("?auth=true forces a real sign-in when no real session exists", async ({ page }) => {
  await page.goto("/invoices?auth=true");
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByLabel("Email (dev login)")).toBeVisible();
});

test("a seeded vendor can sign in for real via the dev-login form", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email (dev login)").fill(SEEDED_VENDOR_EMAIL);
  await page.getByRole("button", { name: "Continue" }).click();

  await expect(page).toHaveURL(/\/invoices$/);
  await expect(page.getByRole("heading", { name: "My Invoices" })).toBeVisible();
  await expect(page.getByText("Maria Santos")).toBeVisible();
});

test("signing out of a real session falls back to demo mode, not a dead end", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Approver / Staff" }).click();
  await page.getByLabel("Email (dev login)").fill(APPROVER_EMAIL);
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page).toHaveURL(/\/approvals$/);

  await page.getByText("Jordan Lee").click();
  // The demo switcher is unavailable while really authenticated — only
  // "Sign out" shows, no "Viewing as (demo switcher)" persona list.
  await expect(page.getByText("Viewing as (demo switcher)")).toHaveCount(0);
  await page.getByRole("button", { name: "Sign out" }).click();

  // Falls back to the demo persona cookie's home (Vendor), not /login.
  await expect(page).toHaveURL(/\/invoices$/);
  await expect(page.getByText("Maria Santos")).toBeVisible();
});
