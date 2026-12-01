import { chromium } from '@playwright/test';
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' });
const p = await ctx.newPage();
await p.goto('http://localhost:3010/contact', { waitUntil: 'networkidle', timeout: 90000 });
await p.waitForTimeout(1500);
const r = await p.evaluate(() => ({
  bg: getComputedStyle(document.body).backgroundColor,
  cls: document.documentElement.className,
  scheme: matchMedia('(prefers-color-scheme: dark)').matches,
}));
console.log(JSON.stringify(r));
await b.close();
