import { expect, test } from "@playwright/test";

test("landing renders", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("health reports booleans only", async ({ request }) => {
  const res = await request.get("/api/health");
  expect(res.ok()).toBe(true);
  const body = await res.json();
  expect(body.ok).toBe(true);
  for (const v of Object.values(body.env)) expect(typeof v).toBe("boolean");
});

test("panel renders its empty state", async ({ page }) => {
  await page.goto("/panel");
  await expect(page.getByRole("heading", { name: "Ventas de hoy" })).toBeVisible();
  await expect(page.getByText("Aún no hay ventas hoy")).toBeVisible();
});
