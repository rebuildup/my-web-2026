import { chromium } from '@playwright/test';
const ports = { a: 3010, b: 3011, c: 3012 };
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
for (const [k, port] of Object.entries(ports)) {
  await p.goto(`http://localhost:${port}/`, { waitUntil: 'networkidle', timeout: 60000 });
  await p.waitForTimeout(2500);
  const n = await p.locator('img[src*="spatial-"]').count();
  const err = await p.locator('text=/error|Error/i').count();
  console.log(k, 'home spatial-imgs:', n, 'err-text:', err);
}
await b.close();
