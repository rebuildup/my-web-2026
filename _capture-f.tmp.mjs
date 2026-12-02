import { chromium } from '@playwright/test';
const routes = [
  ['index', '/'], ['about', '/about'], ['now', '/now'], ['portfolio', '/portfolio'],
  ['portfolio-my-web-2026', '/portfolio/my-web-2026'], ['stack', '/stack'], ['activity', '/activity'],
  ['tools', '/tools'], ['keyboard', '/keyboard'], ['contact', '/contact'],
];
const viewports = [['desktop', 1440, 900], ['mobile', 390, 844]];
const schemes = ['light', 'dark'];
const browser = await chromium.launch();
for (const [vpName, w, h] of viewports) {
  for (const scheme of schemes) {
    const context = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: scheme });
    const page = await context.newPage();
    for (const [rname, path] of routes) {
      try {
        await page.goto('http://127.0.0.1:3002' + path, { waitUntil: 'networkidle', timeout: 30000 });
        await page.waitForTimeout(400);
        await page.screenshot({ path: `/tmp/prop-captures-full/f/${rname}--${vpName}-${scheme}-full.png`, fullPage: true });
      } catch (e) { console.log('FAIL', rname, scheme, vpName, e.message.slice(0, 100)); }
    }
    await context.close();
    console.log('done', vpName, scheme);
  }
}
await browser.close();
console.log('ALL DONE');
