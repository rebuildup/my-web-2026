import { chromium } from '@playwright/test';
const b = await chromium.launch();
const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
await pg.goto('http://localhost:3012/', { waitUntil: 'networkidle' });
const info = await pg.evaluate(() => {
  const plan = document.querySelector('[data-floor-plan]');
  const svg = plan?.querySelector('svg');
  const rects = svg ? [...svg.querySelectorAll('rect')] : [];
  const r = plan?.getBoundingClientRect();
  return {
    planBox: r ? { x: r.x, y: r.y, w: r.width, h: r.height } : null,
    svgViewBox: svg?.getAttribute('viewBox'),
    roomRects: rects.length,
    texts: svg ? [...svg.querySelectorAll('text')].map(t => t.textContent).slice(0, 16) : [],
  };
});
console.log(JSON.stringify(info, null, 1));
await b.close();
