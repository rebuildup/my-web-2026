import { chromium } from '@playwright/test';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto('http://localhost:3012/activity', { waitUntil: 'networkidle' });
await p.waitForTimeout(800);
const r = await p.evaluate(() => {
  const plan = document.querySelector('[data-floor-plan]')?.getBoundingClientRect();
  const h1 = document.querySelector('h1')?.getBoundingClientRect();
  const main = document.querySelector('main')?.getBoundingClientRect();
  return { plan: plan && {l:plan.left,t:plan.top,r:plan.right,b:plan.bottom}, h1: h1 && {l:h1.left,t:h1.top,r:h1.right,b:h1.bottom}, main: main && {l:main.left,w:main.width} };
});
console.log(JSON.stringify(r));
await b.close();
