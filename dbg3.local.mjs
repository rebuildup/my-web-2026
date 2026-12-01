import { chromium } from '@playwright/test';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto('http://localhost:3011/', { waitUntil: 'networkidle', timeout: 90000 });
await p.waitForTimeout(2000);
for (let i = 0; i < 12; i++) { await p.mouse.wheel(0, 3000); await p.waitForTimeout(400); }
await p.waitForTimeout(3000);
const n = await p.locator('img[src*="spatial-"]').count();
console.log('after scroll spatial imgs:', n);
await b.close();
