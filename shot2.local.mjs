import { chromium } from '@playwright/test';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
for (const [k, port] of [['a',3010],['b',3011],['c',3012]]) {
  await p.goto(`http://localhost:${port}/`, { waitUntil: 'networkidle', timeout: 60000 });
  // scroll through the whole page to trigger lazy media, then return to top
  await p.evaluate(async () => {
    const h = document.body.scrollHeight;
    for (let y = 0; y < h; y += 700) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 120)); }
    window.scrollTo(0, 0);
  });
  await p.waitForTimeout(3000);
  const name = `${k}-home2`;
  await p.screenshot({ path: `/tmp/r4/${name}-fv.png` });
  await p.screenshot({ path: `/tmp/r4/${name}-full.png`, fullPage: true });
  console.log(k, 'ok');
}
await b.close();
