import { chromium } from '@playwright/test';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
for (const r of ['/stack', '/keyboard']) {
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(`http://localhost:3010${r}`, { waitUntil: 'networkidle', timeout: 90000 });
  await p.waitForTimeout(1500);
  console.log('===', r);
  errs.slice(0,3).forEach(e => console.log(e.slice(0, 400)));
}
await b.close();
