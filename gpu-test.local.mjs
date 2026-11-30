import { chromium } from '@playwright/test';
const t0 = Date.now();
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu'] });
const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, recordVideo: { dir: '/tmp/gputest', size: { width: 960, height: 600 } } });
const page = await ctx.newPage();
await page.goto('http://127.0.0.1:3010/', { waitUntil: 'domcontentloaded' });
await page.waitForLoadState('networkidle', { timeout: 45000 }).catch(() => {});
console.log('loaded', (Date.now()-t0)/1000);
for (let i = 0; i < 30; i++) { await page.mouse.wheel(0, 800); await page.waitForTimeout(220); }
console.log('wheels done', (Date.now()-t0)/1000);
await ctx.close(); await browser.close();
