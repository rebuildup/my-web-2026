import { chromium } from '@playwright/test';
const ports = { a: 3010, b: 3011, c: 3012 };
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
for (const [k, port] of Object.entries(ports)) {
  await p.goto(`http://localhost:${port}/`, { waitUntil: 'networkidle', timeout: 90000 });
  // scroll through to load lazy media
  await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 800) { scrollTo(0, y); await new Promise(r => setTimeout(r, 120)); } scrollTo(0,0); });
  await p.waitForTimeout(2500);
  await p.screenshot({ path: `/tmp/r5/${k}-home-full.png`, fullPage: true });
  console.log(k, 'ok');
}
await b.close();
