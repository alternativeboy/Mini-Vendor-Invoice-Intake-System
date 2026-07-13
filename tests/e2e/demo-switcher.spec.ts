import { expect, test } from "@playwright/test";

test("the Viewing as dropdown switches identity instantly, honoring role-based routing", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/invoices$/);

  await page.getByText("Maria Santos").click();
  await expect(page.getByText("Viewing as (demo switcher)")).toBeVisible();

  await page.getByText("Sam Okafor").click();
  await expect(page).toHaveURL(/\/approvals$/);
  await expect(page.getByText("Sam Okafor")).toBeVisible();
  // The header chip shows role + DOA Level from the real Approver row, not
  // the demo roster's flavor title ("CFO") — the DB has no title field.
  await expect(page.getByText("Approver · DOA L3")).toBeVisible();

  await page.getByText("Sam Okafor").click();
  await page.getByText("Elena Rodriguez").click();
  await expect(page).toHaveURL(/\/ap-clerk$/);
  await expect(page.getByRole("heading", { name: "Match Monitor" })).toBeVisible();

  await page.getByText("Elena Rodriguez").click();
  await page.getByText("Noah Williams").click();
  await expect(page).toHaveURL(/\/audit$/);
  await expect(page.getByRole("heading", { name: "Audit Trail" })).toBeVisible();

  await page.getByText("Noah Williams").click();
  await page.getByText("Maria Santos", { exact: true }).click();
  await expect(page).toHaveURL(/\/invoices$/);
});

test("a demo-mode visitor can still navigate directly to /login to sign in for real", async ({
  page,
}) => {
  await page.goto("/login");
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("button", { name: "Vendor" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Approver / Staff" })).toBeVisible();
});
