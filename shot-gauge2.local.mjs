import { chromium } from '@playwright/test';
const b = await chromium.launch();
const pg = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 3 });
await pg.goto('http://localhost:3011/', { waitUntil: 'networkidle' });
await pg.evaluate(() => window.scrollTo(0, document.body.scrollHeight * 0.5));
await pg.waitForTimeout(800);
await pg.screenshot({ path: '/tmp/b-gauge2.png', clip: { x: 0, y: 0, width: 1440, height: 22 } });
const readout = await pg.evaluate(() => {
  const el = [...document.querySelectorAll('span')].find(s => s.textContent?.match(/^\d+%$/));
  return el?.textContent;
});
console.log('readout:', readout);
await b.close();
