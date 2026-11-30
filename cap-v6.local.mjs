import { chromium } from '@playwright/test';
const routes = ['/', '/portfolio', '/portfolio/ae-devtools', '/about', '/activity', '/contact', '/links', '/now', '/stack', '/commission', '/keyboard', '/tools', '/tools/color-palette', '/design-system', '/projects/dotfiles'];
const names = { '/':'home', '/portfolio':'portfolio', '/portfolio/ae-devtools':'detail', '/about':'about', '/activity':'activity', '/contact':'contact', '/links':'links', '/now':'now', '/stack':'stack', '/commission':'commission', '/keyboard':'keyboard', '/tools':'tools', '/tools/color-palette':'tool-app', '/design-system':'design-system', '/projects/dotfiles':'projects-dotfiles' };
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
for (const [k, port] of [['a',3010],['b',3011],['c',3012]]) {
  for (const r of routes) {
    try {
      await p.goto(`http://localhost:${port}${r}`, { waitUntil: 'networkidle', timeout: 30000 });
      await p.waitForTimeout(1100);
      await p.screenshot({ path: `/tmp/v6-${k}-${names[r]}.png` });
      console.log(k, names[r], 'ok');
    } catch(e) { console.log(k, names[r], 'FAIL', e.message.slice(0,80)); }
  }
}
await b.close();
