import { chromium } from '@playwright/test';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto('http://localhost:3011/', { waitUntil: 'networkidle', timeout: 90000 });
await p.waitForTimeout(4000);
const r = await p.evaluate(() => ({
  htmlHas: document.documentElement.innerHTML.includes('spatial-'),
  meltyImgs: [...document.querySelectorAll('img')].map(i => i.getAttribute('src')).filter(s => s && s.includes('melty')),
  actorDivs: document.querySelectorAll('div[aria-hidden="true"]').length,
}));
console.log(JSON.stringify(r, null, 1));
await b.close();
