import { chromium } from '@playwright/test';
const routes = ['/contact', '/activity', '/portfolio/kosen-fes-2025'];
const ports = { a: 3010, b: 3011, c: 3012 };
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
for (const [k, port] of Object.entries(ports)) {
  for (const r of routes) {
    await p.goto(`http://localhost:${port}${r}`, { waitUntil: 'networkidle', timeout: 60000 });
    await p.waitForTimeout(1200);
    const res = await p.evaluate(() => ({
      hscroll: document.documentElement.scrollWidth > window.innerWidth + 2,
      sw: document.documentElement.scrollWidth, iw: window.innerWidth,
    }));
    console.log(k, r, 'hscroll=' + res.hscroll, res.sw + 'vs' + res.iw);
  }
}
await b.close();
