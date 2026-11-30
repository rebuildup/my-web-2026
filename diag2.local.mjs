import { chromium } from '@playwright/test';
const t0 = Date.now(); const log = (m) => console.log(((Date.now()-t0)/1000).toFixed(1)+'s', m);
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu'] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, recordVideo: { dir: '/tmp/gputest', size: { width: 1280, height: 800 } } });
const page = await ctx.newPage();
await page.goto('http://127.0.0.1:3010/portfolio', { waitUntil: 'domcontentloaded', timeout: 120000 });
log('goto done');
await page.waitForLoadState('networkidle', { timeout: 45000 }).catch(() => log('ni timeout'));
log('networkidle');
const height = await Promise.race([page.evaluate(() => document.body.scrollHeight).catch(() => 30000), page.waitForTimeout(10000).then(() => 30000)]);
log('height=' + height);
const wheels = Math.min(160, Math.ceil(height / 750));
for (let i = 0; i < wheels; i++) { await page.mouse.wheel(0, 750); await page.waitForTimeout(260); if (i % 20 === 0) log('wheel ' + i); }
log('down done');
for (let i = 0; i < Math.ceil(height / 1500); i++) { await page.mouse.wheel(0, -1500); await page.waitForTimeout(110); }
log('up done');
await page.waitForTimeout(700);
const video = page.video();
if (video) await video.saveAs('/tmp/diag2.webm');
await ctx.close(); await browser.close();
log('saved');
