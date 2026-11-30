import { chromium } from '@playwright/test';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
for (const [k, port] of [['a',3010],['b',3011],['c',3012]]) {
  for (const r of ['/about','/now','/commission','/activity']) {
    const name = r.slice(1);
    await p.goto(`http://localhost:${port}${r}`, { waitUntil: 'networkidle', timeout: 30000 });
    await p.waitForTimeout(1200);
    await p.screenshot({ path: `/tmp/v4-${k}-${name}.png` });
    // also mid-page for about/now to check section frames
    if (r === '/about' || r === '/now') {
      await p.evaluate(() => window.scrollTo(0, 1400));
      await p.waitForTimeout(900);
      await p.screenshot({ path: `/tmp/v4-${k}-${name}-mid.png` });
    }
  }
}
await b.close();
console.log('done');
