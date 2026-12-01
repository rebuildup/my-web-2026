import { chromium } from '@playwright/test';
const b = await chromium.launch();
const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
await pg.goto('http://localhost:3011/', { waitUntil: 'networkidle' });
const m = await pg.evaluate(() => {
  const gauge = [...document.querySelectorAll('div')].find(d => {
    const s = getComputedStyle(d);
    return s.position === 'fixed' && s.top === '0px' && d.getBoundingClientRect().height === 14;
  });
  const nav = document.querySelector('nav[aria-label="Public"], header nav, [data-testid="public-nav-desktop"]')?.closest('div,header,nav');
  const g = gauge?.getBoundingClientRect();
  const n = nav?.getBoundingClientRect();
  return { gauge: g && {top:g.top,bottom:g.bottom,left:g.left,right:g.right}, nav: n && {top:n.top,bottom:n.bottom,left:n.left,right:n.right} };
});
console.log(JSON.stringify(m));
await b.close();
