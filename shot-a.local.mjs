import { chromium } from '@playwright/test';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
for (const [name, url] of [['activity','http://localhost:3010/activity'],['contact','http://localhost:3010/contact']]) {
  await p.goto(url, { waitUntil: 'networkidle' });
  await p.waitForTimeout(800);
  await p.screenshot({ path: `/tmp/a-${name}.png`, fullPage: false });
  await p.screenshot({ path: `/tmp/a-${name}-full.png`, fullPage: true });
}
await b.close();
