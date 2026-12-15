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

test("a charge that doesn't exist says so clearly", async ({ page, request }) => {
  // /cobro reads Firestore from the browser: it needs the NEXT_PUBLIC_FIREBASE_* config, which CI doesn't have.
  // Run it against a configured server: BASE_URL=https://cuadralo-seven.vercel.app or local with .env.local.
  const { env } = await (await request.get("/api/health")).json();
  test.skip(!env.firebase, "needs Firebase config (runs on Vercel or locally with .env.local)");
  await page.goto("/cobro/inexistente");
  await expect(page.getByRole("status")).toHaveText(/Este cobro no existe/);
});

test("a fake invoice link says so clearly and never shows the tax form", async ({ page }) => {
  await page.goto("/factura/token-falso");
  await expect(page.getByRole("heading", { level: 1, name: "Pide tu factura" })).toBeVisible();
  await expect(page.getByText("Este enlace de factura no existe")).toBeVisible();
  await expect(page.getByLabel("RFC")).toHaveCount(0);
});

test("POST /api/invoice-requests rejects a fake token and bad tax data", async ({ request }) => {
  const valid = { legalName: "JUAN PEREZ LOPEZ", taxId: "PELJ800101AB1", taxSystem: "612", zip: "06600", email: "a@example.com", cfdiUse: "G03" };
  const notFound = await request.post("/api/invoice-requests/token-falso", { data: valid });
  expect(notFound.status()).toBe(404);
  expect((await notFound.json()).error.code).toBe("NOT_FOUND");

  const bad = await request.post("/api/invoice-requests/token-falso", { data: { ...valid, taxSystem: "601" } });
  expect(bad.status()).toBe(400);
  expect((await bad.json()).error.fields.taxSystem).toMatch(/empresas/);

  const download = await request.post("/api/invoice-requests/token-falso/download", { data: { format: "pdf" } });
  expect(download.status()).toBe(404);
});

test("every panel route redirects to login when signed out", async ({ page }) => {
  for (const path of ["/panel/mesa", "/panel/ventas/nueva"]) {
    await page.goto(path);
    await expect(page).toHaveURL(new RegExp(`/login\\?next=${encodeURIComponent(path).replace(/\//g, "%2F")}`));
  }
});

test("login inputs show a solid focus ring", async ({ page }) => {
  await page.goto("/login");
  const input = page.locator("form input").first();
  await input.focus();
  const shadow = await input.evaluate((el) => getComputedStyle(el).boxShadow);
  // ring-ring (solid) instead of ring-ring/40: the ring color has no transparency.
  expect(shadow).not.toBe("none");
  expect(shadow).not.toMatch(/rgba\([^)]*,\s*0\.\d+\)|oklab\([^)]*\/\s*0\.\d+\)|oklch\([^)]*\/\s*0\.\d+\)/);
});

test("login and sign-up link to each other and keep where you were going", async ({ page }) => {
  await page.goto("/login?next=%2Fpanel%2Fmesa");
  await page.getByRole("link", { name: "Crea una" }).click();
  await expect(page).toHaveURL(/\/registro\?next=%2Fpanel%2Fmesa/);
  await expect(page.getByRole("heading", { level: 1, name: "Crea tu cuenta" })).toBeVisible();
  await page.getByRole("link", { name: "Entra" }).click();
  await expect(page).toHaveURL(/\/login\?next=%2Fpanel%2Fmesa/);
});

test("sign-up checks the form before creating the account", async ({ page }) => {
  await page.goto("/registro");
  await page.getByLabel("Correo").fill("tienda");
  await page.getByLabel("Contraseña", { exact: true }).fill("corta");
  await page.getByRole("button", { name: "Crear cuenta" }).click();
  await expect(page.getByText("Revisa el correo; parece incompleto.")).toBeVisible();
  await expect(page.getByText("Usa al menos 8 caracteres.")).toBeVisible();
  await expect(page.getByLabel("Correo")).toBeFocused();

  await page.getByLabel("Correo").fill("tienda@example.com");
  await page.getByLabel("Contraseña", { exact: true }).fill("una-contrasena-larga");
  await page.getByLabel("Confirma tu contraseña").fill("otra-contrasena");
  await page.getByRole("button", { name: "Crear cuenta" }).click();
  await expect(page.getByText("Las contraseñas no coinciden.")).toBeVisible();
  await expect(page.getByLabel("Confirma tu contraseña")).toBeFocused();
});

test("GET /api/me requires a session", async ({ request }) => {
  const res = await request.get("/api/me");
  expect(res.status()).toBe(401);
  expect((await res.json()).error.code).toBe("UNAUTHORIZED");
});

test("privacy notice is public and linked from the landing and sign-up", async ({ page }) => {
  await page.goto("/privacidad");
  await expect(page.getByRole("heading", { level: 1, name: "Aviso de privacidad" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Tus derechos" })).toBeVisible();
  await expect(page.locator('a[href^="mailto:"]').first()).toBeVisible();

  await page.goto("/");
  await page.getByRole("link", { name: "Aviso de privacidad" }).click();
  await expect(page).toHaveURL(/\/privacidad$/);

  await page.goto("/registro");
  await page.getByRole("link", { name: "aviso de privacidad" }).click();
  await expect(page).toHaveURL(/\/privacidad$/);
});
