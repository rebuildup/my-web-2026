import { chromium } from '@playwright/test';
const ports = { a: 3010, b: 3011, c: 3012 };
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
for (const [k, port] of Object.entries(ports)) {
  for (const r of ['/', '/contact', '/activity']) {
    await p.goto(`http://localhost:${port}${r}`, { waitUntil: 'networkidle', timeout: 90000 });
    await p.waitForTimeout(2500);
    const n = await p.evaluate(() => document.querySelectorAll('[style*="spatial-"]').length);
    console.log(k, r, 'actor strips:', n);
  }
}
await b.close();
