import { test } from "@playwright/test";

// Screenshots of key screens for design critique. Add routes as they ship.
const routes = [{ name: "landing", path: "/" }];

for (const r of routes) {
  test(`shot ${r.name}`, async ({ page }, info) => {
    await page.goto(r.path);
    await page.screenshot({ path: `artifacts/shots/${r.name}-${info.project.name}.png`, fullPage: true });
  });
}
