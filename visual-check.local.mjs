import { chromium } from '@playwright/test';
const b = await chromium.launch();
const routes = ['/', '/activity', '/contact', '/portfolio', '/about', '/now', '/stack', '/links', '/commission'];
const ports = { a: 3010, b: 3011, c: 3012 };
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
for (const [k, port] of Object.entries(ports)) {
  for (const r of routes) {
    const name = r === '/' ? 'home' : r.slice(1).replace('/', '-');
    try {
      await p.goto(`http://localhost:${port}${r}`, { waitUntil: 'networkidle', timeout: 30000 });
      await p.waitForTimeout(1200);
      await p.screenshot({ path: `/tmp/v3-${k}-${name}.png` });
    } catch (e) { console.log('FAIL', k, r, e.message.slice(0, 80)); }
  }
}
await b.close();
console.log('done');
