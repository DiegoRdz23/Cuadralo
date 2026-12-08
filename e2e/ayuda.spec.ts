import { expect, test } from "@playwright/test";

test("landing links to the CoDi help page", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Cómo pagar con CoDi" }).click();
  await expect(page).toHaveURL(/\/ayuda\/codi$/);
  await expect(page.getByRole("heading", { level: 1, name: "Cómo pagar con CoDi" })).toBeVisible();
});

test("help page explains activation, payment and sources", async ({ page }) => {
  await page.goto("/ayuda/codi");
  await expect(page.getByRole("heading", { name: /activa CoDi/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Paga el código QR" })).toBeVisible();
  await expect(page.getByText("Paga una sola vez")).toBeVisible();
  await expect(page.getByRole("link", { name: /banxico\.org\.mx/ })).toBeVisible();
});

test("primary buttons on the landing are at least 44 px tall", async ({ page }) => {
  await page.goto("/");
  for (const name of ["Entrar al panel", "Ver el panel", "Cómo pagar con CoDi"]) {
    const box = await page.getByRole("link", { name, exact: true }).boundingBox();
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
  }
});
