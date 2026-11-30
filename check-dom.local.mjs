import { chromium } from '@playwright/test';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
for (const url of ['http://localhost:3012/activity','http://localhost:3012/contact','http://localhost:3011/activity','http://localhost:3011/contact']) {
  await p.goto(url, { waitUntil: 'networkidle' });
  const r = await p.evaluate(() => ({
    rooms: document.querySelectorAll('[data-floor-room]').length,
    pieces: document.querySelectorAll('[data-timeline-item]').length,
    channels: document.querySelectorAll('[data-channel-id]').length,
    overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth,
  }));
  console.log(url, JSON.stringify(r));
}
await b.close();
