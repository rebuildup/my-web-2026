import { chromium } from '@playwright/test';
const b = await chromium.launch();
const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
pg.on('pageerror', e => errs.push(String(e)));
pg.on('console', m => { if (m.type()==='error') errs.push(m.text()); });
await pg.goto('http://localhost:3011/', { waitUntil: 'networkidle' });
await pg.evaluate(() => window.scrollTo(0, document.body.scrollHeight * 0.5));
await pg.waitForTimeout(800);
const g = await pg.evaluate(() => {
  const gauge = document.querySelector('[data-spatial-rail]')?.parentElement;
  // find the fixed 14px top element
  const el = [...document.querySelectorAll('div')].find(d => {
    const s = getComputedStyle(d);
    return s.position === 'fixed' && s.top === '0px' && d.getBoundingClientRect().height === 14;
  });
  const readout = el?.querySelector('span');
  return { found: !!el, readout: readout?.textContent, ticks: el ? getComputedStyle(el.children[0]).backgroundImage.slice(0, 60) : null };
});
console.log(JSON.stringify(g), 'errors:', errs.length);
await pg.screenshot({ path: '/tmp/b-gauge.png', clip: { x: 0, y: 0, width: 1440, height: 60 } });
await b.close();
