import { chromium } from '@playwright/test';
const routes = ['/', '/portfolio', '/activity', '/contact'];
const ports = { a: 3010, b: 3011, c: 3012 };
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
for (const [k, port] of Object.entries(ports)) {
  for (const r of routes) {
    const name = r === '/' ? 'home' : r.slice(1);
    try {
      await p.goto(`http://localhost:${port}${r}`, { waitUntil: 'networkidle', timeout: 60000 });
      const deny = p.locator('[data-testid="analytics-consent-deny"]');
      if (await deny.count()) { try { await deny.first().click({ timeout: 3000 }); } catch {} }
      await p.evaluate(async () => {
        const h = document.body.scrollHeight;
        for (let y = 0; y < h; y += 700) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 100)); }
        window.scrollTo(0, 0);
      });
      await p.waitForTimeout(1500);
      await p.screenshot({ path: `/tmp/r4/v2/${k}-${name}-fv.png` });
      await p.screenshot({ path: `/tmp/r4/v2/${k}-${name}-full.png`, fullPage: true });
      console.log(k, name, 'ok');
    } catch (e) { console.log(k, name, 'FAIL', e.message.slice(0,120)); }
  }
}
await b.close();
