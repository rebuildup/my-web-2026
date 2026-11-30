import { chromium } from '@playwright/test';
const [,, port, route, out] = process.argv;
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto(`http://localhost:${port}${route}`, { waitUntil: 'networkidle' });
await p.waitForTimeout(1200);
await p.screenshot({ path: out });
await b.close();
