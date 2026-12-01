import { chromium } from '@playwright/test';
const routes = ['/contact', '/activity'];
const ports = { a: 3010, b: 3011, c: 3012 };
const b = await chromium.launch();
for (const [k, port] of Object.entries(ports)) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  for (const r of routes) {
    const name = r.slice(1);
    await p.goto(`http://localhost:${port}${r}`, { waitUntil: 'networkidle', timeout: 90000 });
    await p.waitForTimeout(2000);
    await p.screenshot({ path: `/tmp/r5/${k}-${name}-fv-mobile.png` });
    console.log(k, name, 'mobile ok');
  }
  await ctx.close();
}
await b.close();
