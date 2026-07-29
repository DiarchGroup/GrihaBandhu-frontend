import { chromium } from "@playwright/test";
const D = process.argv[2];
const w = Number(process.argv[3] ?? 1440), h = Number(process.argv[4] ?? 900);
const tag = process.argv[5] ?? "d";
const browser = await chromium.launch();
for (const p of ["", "services", "about", "portfolio", "locations", "contact", "franchise"]) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await page.goto(`http://localhost:3001/${p}`, { waitUntil: "networkidle" });
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${D}/${tag}-${p || "home"}.png` });
  await page.close();
}
await browser.close();
