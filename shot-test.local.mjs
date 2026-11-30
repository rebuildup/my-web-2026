import { chromium } from '@playwright/test';
const [base, route, out] = process.argv.slice(2);
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.addInitScript(() => { try { localStorage.setItem('my-web-2026:analytics-consent','denied'); } catch {} });
const page = await ctx.newPage();
const failed = [];
page.on('response', r => { if (r.url().includes('/media/') && r.status() >= 400) failed.push(r.status()+' '+r.url()); });
await page.goto(base + route, { waitUntil: 'networkidle', timeout: 240000 });
await page.evaluate(async () => {
  const step = innerHeight * 0.8;
  for (let y = 0; y < document.body.scrollHeight; y += step) { scrollTo(0, y); await new Promise(r => setTimeout(r, 350)); }
  scrollTo(0, 0); await new Promise(r => setTimeout(r, 800));
});
const stats = await page.evaluate(() => {
  const imgs = [...document.images];
  return { total: imgs.length, complete: imgs.filter(i => i.complete).length, natural: imgs.filter(i => i.naturalWidth > 0).length };
});
console.log('img stats', JSON.stringify(stats), 'failed media:', failed.length, failed.slice(0,5));
await page.screenshot({ path: out, fullPage: false });
await browser.close();
