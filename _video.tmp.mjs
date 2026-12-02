import { chromium } from '@playwright/test';
import { mkdirSync, renameSync, readdirSync } from 'node:fs';
const bases = [['d','http://127.0.0.1:3000'],['e','http://127.0.0.1:3001'],['f','http://127.0.0.1:3002']];
const routes = [['index','/'],['portfolio','/portfolio'],['about','/about']];
const vps = [['desktop',1440,900],['mobile',390,844]];
const browser = await chromium.launch();
for (const [prop, base] of bases) {
  for (const [vpName,w,h] of vps) {
    for (const [rname,path] of routes) {
      const dir = `/tmp/prop-videos/${prop}-${vpName}-${rname}`;
      mkdirSync(dir, { recursive: true });
      const context = await browser.newContext({ viewport: { width: w, height: h }, recordVideo: { dir, size: { width: w, height: h } } });
      const page = await context.newPage();
      try {
        await page.goto(base + path, { waitUntil: 'networkidle', timeout: 30000 });
        await page.waitForTimeout(800);
        const height = await page.evaluate(() => document.documentElement.scrollHeight);
        const steps = 24;
        for (let i = 1; i <= steps; i++) {
          await page.evaluate(y => window.scrollTo({ top: y, behavior: 'smooth' }), (height * i) / steps);
          await page.waitForTimeout(350);
        }
        await page.waitForTimeout(600);
      } catch (e) { console.log('FAIL', prop, vpName, rname, e.message.slice(0,80)); }
      await context.close();
      const files = readdirSync(dir).filter(f => f.endsWith('.webm'));
      for (const f of files) renameSync(`${dir}/${f}`, `/tmp/prop-videos/${prop}-${vpName}-${rname}.webm`);
      console.log('done', prop, vpName, rname);
    }
  }
}
await browser.close();
console.log('ALL DONE');
