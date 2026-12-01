import { chromium } from '@playwright/test';
const routes = ['/', '/portfolio', '/portfolio/kosen-fes-2025', '/activity', '/contact', '/now', '/links'];
const ports = { a: 3010, b: 3011, c: 3012 };
const b = await chromium.launch();
for (const [k, port] of Object.entries(ports)) {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(String(e).slice(0, 120)));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 120)); });
  for (const r of routes) {
    errs.length = 0;
    try {
      await p.goto(`http://localhost:${port}${r}`, { waitUntil: 'networkidle', timeout: 90000 });
      await p.waitForTimeout(1500);
      console.log(k, r, errs.length ? 'ERR: ' + errs[0] : 'clean');
    } catch (e) { console.log(k, r, 'NAV-FAIL', e.message.slice(0, 80)); }
  }
  await ctx.close();
}
await b.close();
