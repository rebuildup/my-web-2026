import { createRequire } from 'node:module';
const require = createRequire('/Users/rebui/work/my-web-2026/node_modules/.pnpm/playwright@1.63.0/node_modules/');
const { chromium } = require('playwright');
const b = await chromium.launch();
for (const [port,name] of [[3010,'a'],[3011,'b'],[3012,'c']]) {
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  await pg.addInitScript(() => { try { localStorage.setItem('my-web-2026:analytics-consent', 'denied'); } catch {} });
  await pg.goto(`http://localhost:${port}/stack`, { waitUntil: 'networkidle' });
  await pg.waitForTimeout(700);
  await pg.screenshot({ path: `img/proposals/reviews/round17/${name}-stack-cargo-fv.png`, type: 'png' });
  await pg.close();
}
await b.close();
