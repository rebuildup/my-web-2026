import { chromium } from '@playwright/test';
const ports = { b: 3011, c: 3012 };
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
for (const [k, port] of Object.entries(ports)) {
  await p.goto(`http://localhost:${port}/portfolio/kosen-fes-2025`, { waitUntil: 'networkidle', timeout: 90000 });
  await p.waitForTimeout(3000);
  const n = await p.evaluate(() => document.querySelectorAll('[style*="spatial-"]').length);
  console.log(k, 'portfolio-detail actor strips:', n);
}
await b.close();
