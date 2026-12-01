import { chromium } from '@playwright/test';
const routes = ['/contact', '/activity'];
const ports = { a: 3010, b: 3011, c: 3012 };
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
for (const [k, port] of Object.entries(ports)) {
  for (const r of routes) {
    const name = r.slice(1);
    try {
      await p.goto(`http://localhost:${port}${r}`, { waitUntil: 'networkidle', timeout: 60000 });
      await p.waitForTimeout(2200);
      await p.screenshot({ path: `/tmp/r5/${k}-${name}-fv.png` });
      await p.screenshot({ path: `/tmp/r5/${k}-${name}-full.png`, fullPage: true });
      console.log(k, name, 'ok');
    } catch (e) { console.log(k, name, 'FAIL', e.message.slice(0,120)); }
  }
}
await b.close();
