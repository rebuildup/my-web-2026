import { chromium } from '@playwright/test';
const routes = ['/activity', '/contact', '/', '/portfolio'];
const ports = { a: 3010, b: 3011, c: 3012 };
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
for (const [k, port] of Object.entries(ports)) {
  for (const r of routes) {
    await p.goto(`http://localhost:${port}${r}`, { waitUntil: 'networkidle', timeout: 60000 });
    await p.waitForTimeout(1500);
    const res = await p.evaluate(() => {
      // walk top-level sections of main/document; find vertical gaps between
      // consecutive visible element bands larger than 240px with no text/img
      const els = [...document.querySelectorAll('main section, main header, main > div, body > header, body > main')];
      const bands = els.map(el => el.getBoundingClientRect()).filter(r => r.height > 0);
      bands.sort((x, y) => x.top - y.top);
      const gaps = [];
      for (let i = 1; i < bands.length; i++) {
        const g = bands[i].top - bands[i-1].bottom;
        if (g > 260) gaps.push(Math.round(g));
      }
      const total = document.documentElement.scrollHeight;
      const blank = [...document.querySelectorAll('body *')].filter(el => {
        const r = el.getBoundingClientRect();
        return r.height > 400 && r.width > window.innerWidth * 0.8 && (el.textContent||'').trim().length < 30 && !el.querySelector('img,svg,canvas,video');
      }).length;
      return { total, bigGaps: gaps.slice(0, 8), tallBlank: blank };
    });
    console.log(k, r, 'h=' + res.total, 'gaps=' + JSON.stringify(res.bigGaps), 'blank=' + res.tallBlank);
  }
}
await b.close();
