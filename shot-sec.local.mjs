import { chromium } from '@playwright/test';
const routes = ['/portfolio/kosen-fes-2025', '/now', '/links'];
const ports = { a: 3010, b: 3011, c: 3012 };
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
for (const [k, port] of Object.entries(ports)) {
  for (const r of routes) {
    const name = r === '/' ? 'home' : r.replaceAll('/', '_').replace(/^_/, '');
    try {
      await p.goto(`http://localhost:${port}${r}`, { waitUntil: 'networkidle', timeout: 90000 });
      await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 1200) { scrollTo(0, y); await new Promise(r2 => setTimeout(r2, 80)); } scrollTo(0,0); });
      await p.waitForTimeout(1500);
      await p.screenshot({ path: `/tmp/r5/${k}-${name}-full.png`, fullPage: true });
      console.log(k, name, 'ok');
    } catch (e) { console.log(k, name, 'FAIL', e.message.slice(0,80)); }
  }
}
await b.close();
