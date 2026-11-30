import { chromium } from '@playwright/test';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
for (const url of ['http://localhost:3010/activity','http://localhost:3010/contact']) {
  await p.goto(url, { waitUntil: 'networkidle' });
  const r = await p.evaluate(() => ({
    h1: document.querySelector('h1')?.textContent?.slice(0,40),
    sections: document.querySelectorAll('section').length,
    spreadTags: [...document.querySelectorAll('span')].filter(s=>/SP\.|COLOPHON|ADDR-/.test(s.textContent)).map(s=>s.textContent).slice(0,12),
    overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    timelineItems: document.querySelectorAll('[data-timeline-item]').length,
    channels: document.querySelectorAll('[data-channel-id]').length,
  }));
  console.log(url, JSON.stringify(r));
}
await b.close();
