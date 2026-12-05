import { expect, test } from "@playwright/test";

test("landing renders", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Cuádralo" })).toBeVisible();
});

test("health reports booleans only", async ({ request }) => {
  const res = await request.get("/api/health");
  expect(res.ok()).toBe(true);
  const body = await res.json();
  expect(body.ok).toBe(true);
  for (const v of Object.values(body.env)) expect(typeof v).toBe("boolean");
});
