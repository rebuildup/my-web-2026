import { chromium } from 'playwright';
const targets = [
  { port: 3010, name: 'a', sel: '#commission-works-heading' },
  { port: 3011, name: 'b', sel: '#commission-works-heading' },
  { port: 3012, name: 'c', sel: '#commission-works-heading' },
];
const b = await chromium.launch();
for (const t of targets) {
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const errors = [];
  pg.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  pg.on('pageerror', (e) => errors.push(String(e)));
  await pg.goto(`http://localhost:${t.port}/commission`, { waitUntil: 'networkidle' });
  // scroll the works section into view
  await pg.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (el) el.scrollIntoView({ block: 'start' });
    window.scrollBy(0, -80);
  }, t.sel);
  await pg.waitForTimeout(900);
  await pg.screenshot({ path: `/tmp/commission-${t.name}.png` });
  const imgs = await pg.evaluate(() => [...document.querySelectorAll('#commission-works-heading')].length);
  console.log(t.name, 'worksHeading:', imgs, 'consoleErrors:', errors.length, errors.slice(0,3));
  await pg.close();
}
await b.close();
