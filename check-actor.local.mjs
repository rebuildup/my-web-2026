import { chromium } from '@playwright/test';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto('http://localhost:3010/portfolio/kosen-fes-2025', { waitUntil: 'networkidle', timeout: 60000 });
await p.waitForTimeout(2000);
const n = await p.locator('img[src*="spatial-"]').count();
const box = await p.locator('div[style*="visibility"]').count();
console.log('spatial imgs:', n, 'actor roots:', box);
await b.close();
