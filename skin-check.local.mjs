import { chromium } from '@playwright/test';
const b = await chromium.launch();
for (const [name, port] of [['A',3010],['B',3011],['C',3012]]) {
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await pg.goto(`http://localhost:${port}/design-system`, { waitUntil: 'networkidle' });
  const labels = await pg.evaluate(() => {
    const out = [];
    document.querySelectorAll('section[data-rhythm]').forEach((s, i) => {
      const cs = getComputedStyle(s, '::after');
      const cs2 = getComputedStyle(s, '::before');
      out.push({ i, after: cs.content, before: cs2.content });
    });
    return out.slice(0, 6);
  });
  console.log(name, JSON.stringify(labels));
  await pg.screenshot({ path: `/tmp/skin-${name}-ds.png` });
  await pg.close();
}
await b.close();
