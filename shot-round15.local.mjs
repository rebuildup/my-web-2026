import { createRequire } from 'node:module';
const require = createRequire('/Users/rebui/work/my-web-2026/node_modules/.pnpm/playwright@1.63.0/node_modules/');
const { chromium } = require('playwright');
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
  await pg.addInitScript(() => { try { localStorage.setItem('my-web-2026:analytics-consent', 'denied'); } catch {} });
  await pg.goto(`http://localhost:${t.port}/portfolio/kosen-fes-2025`, { waitUntil: 'networkidle' });
  await pg.waitForTimeout(800);
  await pg.screenshot({ path: `img/proposals/round15/${t.name}-portfolio-detail.webp`, type: 'webp', quality: 82 });
  await pg.close();
}
{
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  await pg.addInitScript(() => { try { localStorage.setItem('my-web-2026:analytics-consent', 'denied'); } catch {} });
  await pg.goto('http://localhost:3012/links', { waitUntil: 'networkidle' });
  await pg.waitForTimeout(800);
  await pg.screenshot({ path: 'img/proposals/round15/c-links-plan-lane.webp', type: 'webp', quality: 82 });
  await pg.close();
}
await b.close();
console.log('done');
