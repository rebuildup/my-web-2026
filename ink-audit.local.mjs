import { chromium } from '@playwright/test';
const ports = { a: 3010, b: 3011, c: 3012 };
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
for (const [k, port] of Object.entries(ports)) {
  await p.goto(`http://localhost:${port}/`, { waitUntil: 'networkidle', timeout: 90000 });
  await p.waitForTimeout(3000);
  // scroll through to trigger lazy media, then measure per-band content coverage
  const bands = await p.evaluate(async () => {
    const H = document.documentElement.scrollHeight;
    const results = [];
    const bandH = 900;
    for (let top = 0; top < H; top += bandH) {
      let ink = 0;
      document.querySelectorAll('img, svg, canvas, video, h1, h2, h3, p, li, a, section > div, article').forEach(el => {
        const r = el.getBoundingClientRect();
        const y = r.top + scrollY;
        if (y + r.height < top || y > top + bandH) return;
        ink += Math.min(r.bottom, top + bandH) - Math.max(r.top, top);
      });
      results.push({ top, coverage: Math.round(ink / (bandH * window.innerWidth) * 1000) / 10 });
    }
    return results;
  });
  const sparse = bands.filter(x => x.coverage < 1.5);
  console.log(k, 'bands=' + bands.length, 'sparse(<1.5%):', JSON.stringify(sparse.slice(0,10)));
}
await b.close();
