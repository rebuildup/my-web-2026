import { chromium } from '@playwright/test';
const b = await chromium.launch();
const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
await pg.goto('http://localhost:3011/', { waitUntil: 'networkidle' });
const els = await pg.evaluate(() => {
  const out = [];
  for (const el of document.querySelectorAll('body *')) {
    const s = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    if ((s.position === 'fixed' || s.position === 'sticky') && r.top <= 20 && r.height > 0 && r.width > 200) {
      out.push({ tag: el.tagName, cls: (el.className||'').toString().slice(0,60), pos: s.position, top: r.top, h: r.height, z: s.zIndex, text: (el.textContent||'').slice(0,60) });
    }
  }
  return out.slice(0, 10);
});
console.log(JSON.stringify(els, null, 1));
await b.close();
