import { chromium } from '@playwright/test';
const routes = ['', 'about', 'now', 'links', 'stack', 'keyboard', 'tools', 'projects/dotfiles', 'design-system', 'portfolio', 'activity', 'contact', 'commission'];
const b = await chromium.launch();
for (const [name, port] of [['a',3010],['b',3011],['c',3012]]) {
  const pg = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const bad = [];
  pg.on('pageerror', e => bad.push(`pageerror:${String(e).slice(0,80)}`));
  pg.on('console', m => { if (m.type()==='error') bad.push(m.text().slice(0,100)); });
  for (const r of routes) {
    bad.length = 0;
    await pg.goto(`http://localhost:${port}/${r}`, { waitUntil: 'networkidle', timeout: 30000 }).catch(e => bad.push('navfail'));
    await pg.waitForTimeout(400);
    if (bad.length) console.log(name, `/${r}`, '->', bad.slice(0,3));
  }
  console.log(name, 'sweep done');
  await pg.close();
}
await b.close();
