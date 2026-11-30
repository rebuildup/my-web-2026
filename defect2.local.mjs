import { chromium } from '@playwright/test';
const routes = ['/tools', '/portfolio/aulymo-v03', '/about', '/stack'];
const b = await chromium.launch();
for (const [name, port] of [['A',3010],['B',3011],['C',3012]]) {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(() => { try { localStorage.setItem('my-web-2026:analytics-consent','denied'); } catch {} });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(String(e).slice(0,120)));
  for (const r of routes) {
    await pg.goto(`http://localhost:${port}${r}`, { waitUntil: 'networkidle', timeout: 90000 });
    await pg.evaluate(async () => { for (let y=0;y<document.body.scrollHeight;y+=2000){scrollTo(0,y);await new Promise(r=>setTimeout(r,50));} scrollTo(0,0); });
    const info = await pg.evaluate(() => ({
      ox: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      broken: [...document.images].filter(i=>i.complete&&i.naturalWidth===0).length,
    }));
    console.log(name, r, JSON.stringify(info), errs.length? 'ERR:'+errs[0]: '');
  }
  await ctx.close();
}
await b.close();
