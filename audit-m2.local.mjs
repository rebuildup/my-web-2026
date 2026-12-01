import { chromium } from '@playwright/test';
const ports = { b: 3011, c: 3012 };
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
for (const [k, port] of Object.entries(ports)) {
  await p.goto(`http://localhost:${port}/contact`, { waitUntil: 'networkidle', timeout: 60000 });
  await p.waitForTimeout(1200);
  const res = await p.evaluate(() => ({
    hscroll: document.documentElement.scrollWidth > window.innerWidth + 2,
    sw: document.documentElement.scrollWidth,
  }));
  console.log(k, 'contact mobile hscroll=' + res.hscroll, res.sw);
}
await b.close();
