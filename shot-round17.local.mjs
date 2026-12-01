import { createRequire } from 'node:module';
const require = createRequire('/Users/rebui/work/my-web-2026/node_modules/.pnpm/playwright@1.63.0/node_modules/');
const { chromium } = require('playwright');
const b = await chromium.launch();
const jobs = [
  { port: 3010, name: 'a', route: 'stack' },
  { port: 3011, name: 'b', route: 'stack' },
  { port: 3012, name: 'c', route: 'stack' },
  { port: 3010, name: 'a', route: 'projects/dotfiles' },
  { port: 3012, name: 'c', route: 'projects/dotfiles' },
];
for (const t of jobs) {
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  await pg.addInitScript(() => { try { localStorage.setItem('my-web-2026:analytics-consent', 'denied'); } catch {} });
  await pg.goto(`http://localhost:${t.port}/${t.route}`, { waitUntil: 'networkidle' });
  await pg.waitForTimeout(700);
  const slug = t.route.replace('/', '-');
  await pg.screenshot({ path: `img/proposals/round17/${t.name}-${slug}.webp`, type: 'webp', quality: 82 });
  console.log(t.name, t.route);
  await pg.close();
}
await b.close();
