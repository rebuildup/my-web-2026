import { chromium } from '@playwright/test';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto('http://localhost:3010/', { waitUntil: 'networkidle', timeout: 60000 });
await p.waitForTimeout(2000);
await p.screenshot({ path: '/tmp/r4/a2-home-fv.png' });
await p.screenshot({ path: '/tmp/r4/a2-home-full.png', fullPage: true });
// scroll to evidence section
await p.evaluate(() => document.querySelector('#works')?.scrollIntoView());
await p.waitForTimeout(1200);
await p.screenshot({ path: '/tmp/r4/a2-home-works.png' });
await b.close();
