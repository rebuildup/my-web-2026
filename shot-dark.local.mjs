import { chromium } from '@playwright/test';
const routes = ['/contact', '/activity'];
const ports = { a: 3010, b: 3011, c: 3012 };
const b = await chromium.launch();
for (const [k, port] of Object.entries(ports)) {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, colorScheme: 'dark' });
  const p = await ctx.newPage();
  for (const r of routes) {
    const name = r.slice(1);
    await p.goto(`http://localhost:${port}${r}`, { waitUntil: 'networkidle', timeout: 90000 });
    await p.waitForTimeout(2000);
    await p.screenshot({ path: `/tmp/r5/${k}-${name}-fv-dark.png` });
    console.log(k, name, 'dark ok');
  }
  await ctx.close();
}
await b.close();
