import { chromium } from '@playwright/test';
const routes = ['/about', '/stack', '/commission', '/keyboard', '/design-system', '/projects/dotfiles'];
const ports = { a: 3010, b: 3011, c: 3012 };
const b = await chromium.launch();
for (const [k, port] of Object.entries(ports)) {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage();
  for (const r of routes) {
    const errs = [];
    const h = m => { if (m.type() === 'error') errs.push(m.text().slice(0, 90)); };
    const pe = e => errs.push(String(e).slice(0, 90));
    p.on('console', h); p.on('pageerror', pe);
    try {
      await p.goto(`http://localhost:${port}${r}`, { waitUntil: 'networkidle', timeout: 90000 });
      await p.waitForTimeout(1200);
      console.log(k, r, errs.length ? 'ERR: ' + errs[0] : 'clean');
    } catch (e) { console.log(k, r, 'NAV-FAIL'); }
    p.off('console', h); p.off('pageerror', pe);
  }
  await ctx.close();
}
await b.close();
