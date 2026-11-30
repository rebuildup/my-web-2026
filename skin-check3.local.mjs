import { chromium } from '@playwright/test';
const b = await chromium.launch();
const routes = ['/tools', '/keyboard', '/projects/dotfiles', '/now', '/stack', '/activity'];
for (const [name, port] of [['A',3010],['B',3011],['C',3012]]) {
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
  for (const r of routes) {
    await pg.goto(`http://localhost:${port}${r}`, { waitUntil: 'domcontentloaded' });
    await pg.waitForTimeout(1200);
    const res = await pg.evaluate(() => {
      const secs = document.querySelectorAll('section[data-rhythm]');
      let labelled = 0;
      secs.forEach(s => {
        const c = getComputedStyle(s, '::before').content !== 'none' || getComputedStyle(s, '::after').content !== 'none';
        if (c) labelled++;
      });
      return { sections: secs.length, labelled, overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth + 2 };
    });
    console.log(name, r, JSON.stringify(res));
  }
  await pg.close();
}
await b.close();
