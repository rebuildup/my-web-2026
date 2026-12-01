import { chromium } from 'playwright';
const targets = [
  { port: 3010, name: 'a' },
  { port: 3011, name: 'b' },
  { port: 3012, name: 'c' },
];
const b = await chromium.launch();
for (const t of targets) {
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  const errors = [];
  pg.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  pg.on('pageerror', (e) => errors.push(String(e)));
  await pg.goto(`http://localhost:${t.port}/commission`, { waitUntil: 'networkidle' });
  await pg.evaluate(() => document.querySelector('#commission-works-heading')?.scrollIntoView({ block: 'start' }));
  await pg.waitForTimeout(800);
  await pg.screenshot({ path: `/tmp/${t.name}-works-kind.png` });
  await pg.screenshot({ path: `/tmp/${t.name}-full-kind.png`, fullPage: true });
  const labels = await pg.evaluate(() => [...document.querySelectorAll('#commission-works-heading')].length);
  console.log(t.name, 'heading:', labels, 'errors:', errors.length);
  await pg.close();
}
await b.close();
