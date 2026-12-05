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

test("panel redirects to login when signed out", async ({ page }) => {
  await page.goto("/panel");
  await expect(page).toHaveURL(/\/login\?next=%2Fpanel/);
  await expect(page.getByRole("heading", { name: "Entra a tu panel" })).toBeVisible();
});

test("POST /api/sales requires a session", async ({ request }) => {
  const res = await request.post("/api/sales", { data: { concept: "x", amount: 1 } });
  expect(res.status()).toBe(401);
  expect((await res.json()).error.code).toBe("UNAUTHORIZED");
});

test("POST /api/webhooks/pey never accepts an unsigned event", async ({ request }) => {
  const res = await request.post("/api/webhooks/pey", { data: { type: "codi.qr.payment_received", amount: 1 } });
  // 503 when the secret is not configured (CI), 401 when it is.
  expect([401, 503]).toContain(res.status());
});
