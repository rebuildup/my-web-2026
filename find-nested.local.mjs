import { chromium } from '@playwright/test';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto('http://localhost:3011/activity', { waitUntil: 'networkidle', timeout: 90000 });
await p.waitForTimeout(2000);
const r = await p.evaluate(() => {
  const bad = [];
  document.querySelectorAll('a').forEach(a => {
    if (a.querySelector('a')) bad.push({ outer: a.href?.slice(0,60), text: (a.textContent||'').slice(0,50), inner: a.querySelector('a')?.href?.slice(0,60) });
  });
  return bad.slice(0, 8);
});
console.log(JSON.stringify(r, null, 1));
await b.close();
