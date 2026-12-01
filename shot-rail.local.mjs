import { chromium } from '@playwright/test';
const b = await chromium.launch();
const pg = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
const errs = [];
pg.on('pageerror', e => errs.push(String(e)));
pg.on('console', m => { if (m.type()==='error') errs.push(m.text()); });
await pg.goto('http://localhost:3011/now', { waitUntil: 'networkidle' });
await pg.waitForTimeout(800);
const rail = await pg.evaluate(() => {
  const el = document.querySelector('[data-spatial-rail]');
  const s = el ? getComputedStyle(el) : null;
  const dots = [...document.querySelectorAll('[data-active]')].length;
  return { bg: s?.backgroundImage?.slice(0, 80), dots };
});
console.log(JSON.stringify(rail), 'errors:', errs.length);
await pg.screenshot({ path: '/tmp/b-rail.png', clip: { x: 0, y: 0, width: 300, height: 900 } });
await b.close();
