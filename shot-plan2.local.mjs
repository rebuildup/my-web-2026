import { chromium } from '@playwright/test';
const b = await chromium.launch();
const pg = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
await pg.goto('http://localhost:3012/', { waitUntil: 'networkidle' });
await pg.waitForTimeout(800);
const plan = await pg.evaluate(() => {
  const el = document.querySelector('[data-floor-plan]');
  const r = el.getBoundingClientRect();
  return { x: r.x, y: r.y, w: r.width, h: r.height };
});
console.log(JSON.stringify(plan));
await pg.screenshot({ path: '/tmp/c-plan-card.png', clip: { x: plan.x - 8, y: plan.y - 8, width: plan.w + 16, height: Math.min(plan.h, 460) } });
await b.close();
