import { chromium } from '@playwright/test';
const ports = { a: 3010, b: 3011, c: 3012 };
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
for (const [k, port] of Object.entries(ports)) {
  await p.goto(`http://localhost:${port}/portfolio`, { waitUntil: 'networkidle', timeout: 90000 });
  await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 1200) { scrollTo(0, y); await new Promise(r => setTimeout(r, 80)); } scrollTo(0,0); });
  await p.waitForTimeout(1500);
  await p.screenshot({ path: `/tmp/r5/${k}-portfolio-full.png`, fullPage: true });
  console.log(k, 'ok');
}
await b.close();
