import { createRequire } from 'node:module';
const require = createRequire('/Users/rebui/work/my-web-2026/node_modules/.pnpm/playwright@1.63.0/node_modules/');
const { chromium } = require('playwright');
const targets = [
  { port: 3010, name: 'a' },
  { port: 3011, name: 'b' },
  { port: 3012, name: 'c' },
];
const routes = ['keyboard', 'tools', 'design-system', 'projects/dotfiles'];
const b = await chromium.launch();
for (const t of targets) {
  for (const r of routes) {
    const pg = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
    const errors = [];
    pg.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    pg.on('pageerror', (e) => errors.push(String(e)));
    await pg.addInitScript(() => { try { localStorage.setItem('my-web-2026:analytics-consent', 'denied'); } catch {} });
    await pg.goto(`http://localhost:${t.port}/${r}`, { waitUntil: 'networkidle' });
    await pg.waitForTimeout(700);
    const slug = r.replace('/', '-');
    await pg.screenshot({ path: `img/proposals/reviews/round16/${t.name}-${slug}-fv.png`, type: 'png' });
    console.log(t.name, r, 'errors:', errors.length);
    await pg.close();
  }
}
await b.close();
