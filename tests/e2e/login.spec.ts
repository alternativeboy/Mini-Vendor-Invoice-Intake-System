import { expect, test } from "@playwright/test";

const SEEDED_VENDOR_EMAIL = "maria.santos@example.com";

test("redirects an unauthenticated visitor to /login", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByLabel("Vendor email (dev login)")).toBeVisible();
});

test("a seeded vendor can log in and reach an empty My Invoices page", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Vendor email (dev login)").fill(SEEDED_VENDOR_EMAIL);
  await page.getByRole("button", { name: "Continue" }).click();

  await expect(page).toHaveURL(/\/invoices$/);
  await expect(page.getByRole("heading", { name: "My Invoices" })).toBeVisible();
  await expect(page.getByText("Maria Santos")).toBeVisible();
  await expect(page.getByText("No invoices yet.")).toBeVisible();
});

test("signing out returns to the login page and re-guards /invoices", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Vendor email (dev login)").fill(SEEDED_VENDOR_EMAIL);
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page).toHaveURL(/\/invoices$/);

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login$/);

  await page.goto("/invoices");
  await expect(page).toHaveURL(/\/login$/);
});
