import { chromium } from '@playwright/test';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto('http://localhost:3010/activity', { waitUntil: 'networkidle', timeout: 60000 });
await p.waitForTimeout(1200);
// open archive disclosure first? No — click a year-index link directly.
const link = p.locator('a[href^="#activity-year-"]').first();
console.log('links:', await p.locator('a[href^="#activity-year-"]').count());
await link.click();
await p.waitForTimeout(1200);
const st = await p.evaluate(() => ({
  open: document.getElementById('activity-archive')?.open,
  hash: location.hash,
  targetTop: document.querySelector(location.hash)?.getBoundingClientRect().top,
}));
console.log(JSON.stringify(st));
await b.close();
