import { chromium } from '@playwright/test';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
for (const r of ['/contact', '/activity', '/portfolio/kosen-fes-2025']) {
  await p.goto(`http://localhost:3010${r}`, { waitUntil: 'networkidle', timeout: 90000 });
  await p.waitForTimeout(2500);
  const n = await p.locator('img[src*="spatial-"]').count();
  console.log('a', r, 'spatial imgs:', n);
}
await b.close();
