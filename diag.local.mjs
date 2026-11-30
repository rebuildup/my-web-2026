import { chromium } from '@playwright/test';
const t0 = Date.now(); const log = (m) => console.log(((Date.now()-t0)/1000).toFixed(1)+'s', m);
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
log('goto...');
await page.goto('http://127.0.0.1:3010/', { waitUntil: 'domcontentloaded', timeout: 120000 });
log('domcontentloaded');
await page.waitForLoadState('networkidle', { timeout: 60000 }).catch(() => log('networkidle timeout'));
log('networkidle done');
const r = await page.evaluate(async () => {
  const t = Date.now();
  const step = innerHeight * 0.8;
  let steps = 0;
  for (let y = 0; y < document.body.scrollHeight && steps < 140; y += step, steps++) {
    scrollTo(0, y);
    await new Promise(r => setTimeout(r, 280));
  }
  return { steps, ms: Date.now() - t, sh: document.body.scrollHeight };
});
log('scroll done ' + JSON.stringify(r));
await browser.close();
