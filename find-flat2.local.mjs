import { chromium } from '@playwright/test';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto('http://localhost:3011/', { waitUntil: 'networkidle', timeout: 90000 });
await p.waitForTimeout(2000);
const res = await p.evaluate(() => {
  // find elements intersecting y 3200-4300 with substantial height but little content
  const out = [];
  document.querySelectorAll('section, div, article, a, img').forEach(el => {
    const r = el.getBoundingClientRect();
    const y = r.top + scrollY;
    if (y + r.height < 3200 || y > 4300) return;
    if (r.height < 150) return;
    out.push({ tag: el.tagName, y: Math.round(y), h: Math.round(r.height), txt: (el.textContent||'').trim().slice(0,40), cls: (el.className||'').toString().slice(0,60) });
  });
  return out.slice(0, 20);
});
console.log(JSON.stringify(res, null, 1));
await b.close();
