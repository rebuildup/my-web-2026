import { chromium } from '@playwright/test';
const ports = { b: 3011, c: 3012 };
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
for (const [k, port] of Object.entries(ports)) {
  await p.goto(`http://localhost:${port}/`, { waitUntil: 'networkidle', timeout: 90000 });
  await p.waitForTimeout(6000);
  const n = await p.locator('img[src*="spatial-"]').count();
  const n2 = await p.evaluate(() => document.querySelectorAll('img').length);
  console.log(k, 'spatial:', n, 'all imgs:', n2);
}
await b.close();
