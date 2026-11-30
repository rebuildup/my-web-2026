import { chromium } from '@playwright/test';
const routes = { pdetail:'/portfolio/my-web-2026', commission:'/commission', keyboard:'/keyboard' };
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
for (const [k, port] of [['a',3010],['b',3011],['c',3012]]) {
  for (const [name, r] of Object.entries(routes)) {
    await p.goto(`http://localhost:${port}${r}`, { waitUntil: 'networkidle', timeout: 30000 });
    await p.waitForTimeout(1200);
    await p.screenshot({ path: `/tmp/v12-${k}-${name}-full.png`, fullPage: true });
    console.log(k, name, 'ok');
  }
}
await b.close();
