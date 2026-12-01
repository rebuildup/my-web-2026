import { chromium } from '@playwright/test';
const b = await chromium.launch();
for (const [name, port] of [['a',3010],['b',3011],['c',3012]]) {
  for (const [mode, scheme] of [['mobile','light'],['desktop','dark']]) {
    const pg = await b.newPage({ viewport: mode==='mobile' ? {width:390,height:844} : {width:1440,height:900}, colorScheme: scheme });
    const errs = [];
    pg.on('pageerror', e => errs.push(String(e)));
    pg.on('console', m => { if (m.type()==='error') errs.push(m.text()); });
    await pg.goto(`http://localhost:${port}/commission`, { waitUntil: 'networkidle' });
    await pg.waitForTimeout(900);
    const m = await pg.evaluate(() => ({
      hScroll: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
      worksImgs: [...document.querySelectorAll('#commission-works-heading ~ * img, section img')].filter(i => i.src.includes('/media/')).length,
      brokenImgs: [...document.images].filter(i => i.complete && i.naturalWidth === 0).length,
    }));
    console.log(name, mode, scheme, JSON.stringify(m), 'errors:', errs.length);
    await pg.close();
  }
}
await b.close();
