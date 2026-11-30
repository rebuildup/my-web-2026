import { chromium } from '@playwright/test';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
for (const [k, port] of [['a',3010],['b',3011],['c',3012]]) {
  await p.goto(`http://localhost:${port}/keyboard`, { waitUntil: 'networkidle', timeout: 30000 });
  await p.waitForTimeout(1200);
  await p.screenshot({ path: `/tmp/v13-${k}-keyboard-full.png`, fullPage: true });
  console.log(k, 'ok');
}
await b.close();
