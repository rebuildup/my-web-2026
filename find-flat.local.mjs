import { chromium } from '@playwright/test';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto('http://localhost:3011/', { waitUntil: 'networkidle', timeout: 90000 });
await p.waitForTimeout(2000);
const secs = await p.evaluate(() => {
  return [...document.querySelectorAll('[data-spatial-section], section, header, main > *')].map(el => {
    const r = el.getBoundingClientRect();
    const y = r.top + scrollY;
    if (r.height < 200) return null;
    const label = el.getAttribute('data-spatial-section') || el.querySelector('[class*="station"], .stationFlag, span')?.textContent?.slice(0,30) || el.tagName;
    return { y: Math.round(y), h: Math.round(r.height), label: String(label).slice(0,50) };
  }).filter(Boolean).sort((a,b)=>a.y-b.y).slice(0, 25);
});
console.log(JSON.stringify(secs, null, 0));
await b.close();
