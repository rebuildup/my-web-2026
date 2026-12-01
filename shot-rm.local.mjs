import { chromium } from '@playwright/test';
const b = await chromium.launch();
for (const [name, port] of [['a',3010],['b',3011],['c',3012]]) {
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, reducedMotion: 'reduce' });
  const errs = [];
  pg.on('pageerror', e => errs.push(String(e)));
  pg.on('console', m => { if (m.type()==='error') errs.push(m.text()); });
  await pg.goto(`http://localhost:${port}/commission`, { waitUntil: 'networkidle' });
  await pg.waitForTimeout(800);
  await pg.evaluate(() => {
    const el = document.querySelector('#commission-works-heading');
    if (el) { el.scrollIntoView({block:'start'}); window.scrollBy(0,-72); }
  });
  await pg.waitForTimeout(600);
  await pg.screenshot({ path: `/tmp/rm-commission-${name}.png` });
  console.log(name, 'errors:', errs.length);
  await pg.close();
}
await b.close();
