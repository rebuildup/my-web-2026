import { chromium } from '@playwright/test';
const routes = {
  home:'/', portfolio:'/portfolio', pdetail:'/portfolio/my-web-2026',
  about:'/about', activity:'/activity', contact:'/contact', links:'/links',
  now:'/now', stack:'/stack', commission:'/commission', keyboard:'/keyboard',
  tools:'/tools', toolapp:'/tools/color-palette', dsys:'/design-system',
  dotfiles:'/projects/dotfiles',
};
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
for (const [k, port] of [['a',3010],['b',3011],['c',3012]]) {
  for (const [name, r] of Object.entries(routes)) {
    try {
      await p.goto(`http://localhost:${port}${r}`, { waitUntil: 'networkidle', timeout: 30000 });
      await p.waitForTimeout(1000);
      await p.screenshot({ path: `/tmp/final-${k}-${name}.png`, fullPage: true });
      console.log(k, name, 'ok');
    } catch (e) { console.log(k, name, 'FAIL', String(e).slice(0,80)); }
  }
}
await b.close();
