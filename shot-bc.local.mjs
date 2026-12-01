import { chromium } from '@playwright/test';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
await p.goto('http://localhost:3011/contact', { waitUntil: 'networkidle', timeout: 60000 });
await p.waitForTimeout(2200);
await p.screenshot({ path: '/tmp/r5/b-contact-fv.png' });
await p.screenshot({ path: '/tmp/r5/b-contact-full.png', fullPage: true });
await b.close();
console.log('ok');
