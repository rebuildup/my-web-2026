import { chromium } from '@playwright/test';
const routes = [
  ['index', '/'], ['about', '/about'], ['now', '/now'], ['portfolio', '/portfolio'],
  ['portfolio-my-web-2026', '/portfolio/my-web-2026'], ['stack', '/stack'], ['activity', '/activity'],
  ['tools', '/tools'], ['keyboard', '/keyboard'], ['contact', '/contact'],
];
const bases = [['d', 'http://127.0.0.1:3000'], ['e', 'http://127.0.0.1:3001'], ['f', 'http://127.0.0.1:3002']];
const viewports = [['desktop', 1440, 900], ['mobile', 390, 844]];
const schemes = ['light', 'dark'];
const browser = await chromium.launch();
for (const [prop, base] of bases) {
  for (const [vpName, w, h] of viewports) {
    for (const scheme of schemes) {
      const context = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: scheme });
      const page = await context.newPage();
      for (const [rname, path] of routes) {
        const out = `/tmp/prop-captures/${prop}/${rname}--${vpName}-${scheme}-firstview.png`;
        try {
          const resp = await page.goto(base + path, { waitUntil: 'networkidle', timeout: 30000 });
          await page.waitForTimeout(400);
          await page.screenshot({ path: out });
          if (resp.status() !== 200) console.log('HTTP', prop, rname, resp.status());
        } catch (e) { console.log('FAIL', prop, rname, scheme, vpName, e.message.slice(0, 100)); }
      }
      await context.close();
      console.log('done', prop, vpName, scheme);
    }
  }
}
await browser.close();
console.log('ALL DONE');
