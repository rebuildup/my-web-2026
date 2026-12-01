import { chromium } from '@playwright/test';
const routes = ['/activity', '/contact'];
const ports = { a: 3010, b: 3011, c: 3012 };
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
for (const [k, port] of Object.entries(ports)) {
  for (const r of routes) {
    const name = r.slice(1);
    await p.goto(`http://localhost:${port}${r}`, { waitUntil: 'networkidle', timeout: 60000 });
    const deny = p.locator('[data-testid="analytics-consent-deny"]');
    if (await deny.count()) { try { await deny.first().click({ timeout: 2000 }); } catch {} }
    await p.waitForTimeout(1200);
    await p.screenshot({ path: `/tmp/r5/${k}-${name}-fv.png` });
    await p.evaluate(async () => { const h = document.body.scrollHeight; for (let y=0;y<h;y+=800){window.scrollTo(0,y);await new Promise(r=>setTimeout(r,80));} window.scrollTo(0,0); });
    await p.waitForTimeout(800);
    await p.screenshot({ path: `/tmp/r5/${k}-${name}-full.png`, fullPage: true });
    console.log(k, name, 'ok');
  }
}
await b.close();
