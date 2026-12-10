import { test } from "@playwright/test";

// Screenshots of key screens for design critique. Add routes as they ship.
const routes = [
  { name: "landing", path: "/" },
  { name: "login", path: "/login" },
  { name: "panel", path: "/panel" },
  { name: "panel-nueva", path: "/panel/ventas/nueva" },
  { name: "panel-mesa", path: "/panel/mesa" },
  { name: "factura-no-existe", path: "/factura/token-falso" },
  { name: "ayuda-codi", path: "/ayuda/codi" },
];

for (const r of routes) {
  test(`shot ${r.name}`, async ({ page }, info) => {
    await page.goto(r.path);
    await page.waitForTimeout(1800); // let the one-time landing transition finish
    await page.screenshot({ path: `artifacts/shots/${r.name}-${info.project.name}.png`, fullPage: true });
  });
}
