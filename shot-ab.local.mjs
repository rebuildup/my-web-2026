import { chromium } from '@playwright/test';
const jobs = [['a',3010],['b',3011]];
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
for (const [k, port] of jobs) {
  await p.goto(`http://localhost:${port}/activity`, { waitUntil: 'networkidle', timeout: 60000 });
  await p.waitForTimeout(2200);
  await p.screenshot({ path: `/tmp/r5/${k}-activity-fv.png` });
  await p.screenshot({ path: `/tmp/r5/${k}-activity-full.png`, fullPage: true });
  console.log(k, 'ok');
}
await b.close();
