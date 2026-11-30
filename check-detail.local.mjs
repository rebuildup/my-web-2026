import { chromium } from '@playwright/test';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto('http://localhost:3012/portfolio', { waitUntil: 'networkidle' });
const href = await p.evaluate(() => document.querySelector('a[href^="/portfolio/"]')?.getAttribute('href'));
console.log('detail:', href);
await p.goto('http://localhost:3012' + href, { waitUntil: 'networkidle' });
await p.waitForTimeout(600);
const res = await p.evaluate(() => {
  const plan = document.querySelector('[data-floor-plan]')?.getBoundingClientRect();
  const hits = [];
  document.querySelectorAll('h1,h2,h3,p,a,img,figcaption,li').forEach(el => {
    if (el.closest('[data-floor-plan]')) return;
    const rc = el.getBoundingClientRect();
    if (!rc.width || !rc.height) return;
    if (!(rc.right < plan.left || rc.left > plan.right || rc.bottom < plan.top || rc.top > plan.bottom))
      hits.push(`${el.tagName}:${(el.textContent||'').trim().slice(0,40)}`);
  });
  return hits.slice(0,6);
});
console.log(JSON.stringify(res));
await b.close();
