import { chromium } from '@playwright/test';
const b = await chromium.launch();
for (const [name, port] of [['A',3010],['B',3011],['C',3012]]) {
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await pg.goto(`http://localhost:${port}/design-system`, { waitUntil: 'networkidle' });
  const info = await pg.evaluate(() => {
    // find first section with a pseudo label and measure overlap with its h2
    const secs = [...document.querySelectorAll('section[data-rhythm]')];
    return secs.slice(0,4).map(s => {
      const h2 = s.querySelector('h2');
      const r = s.getBoundingClientRect();
      const hr = h2 ? h2.getBoundingClientRect() : null;
      return { top: Math.round(r.top), h2top: hr ? Math.round(hr.top) : null, h2left: hr ? Math.round(hr.left) : null };
    });
  });
  console.log(name, JSON.stringify(info));
  await pg.close();
}
await b.close();
