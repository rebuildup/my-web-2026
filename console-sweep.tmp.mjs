import { chromium } from '@playwright/test';
const routes = process.argv[2].split(',');
const base = process.argv[3];
const browser = await chromium.launch();
const page = await browser.newPage();
for (const r of routes) {
  const errors = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0,200)); });
  page.on('pageerror', e => errors.push('PAGEERROR: '+String(e).slice(0,200)));
  await page.goto(base + r, { waitUntil: 'networkidle', timeout: 30000 }).catch(e=>errors.push('NAV: '+e.message));
  await page.waitForTimeout(800);
  console.log(`=== ${r} ===`);
  console.log(errors.length ? errors.join('\n') : 'clean');
}
await browser.close();
