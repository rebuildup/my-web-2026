import { test } from '@playwright/test';
import { writeFileSync } from 'node:fs';
test('measure', async ({ page }) => {
  const out: any = {};
  for (const w of [1024, 1280, 1440]) {
    await page.setViewportSize({ width: w, height: 900 });
    await page.goto('http://127.0.0.1:3023/keyboard', { waitUntil: 'networkidle' });
    out[`kb${w}`] = await page.evaluate(() => {
      return [...document.querySelectorAll('section[aria-label*="キー配置"]')].map(el => ({ sw: el.scrollWidth, cw: el.clientWidth, label: (el as HTMLElement).getAttribute('aria-label')?.slice(0,20) }));
    });
    await page.goto('http://127.0.0.1:3023/stack', { waitUntil: 'networkidle' });
    out[`stack${w}`] = await page.evaluate(() => {
      const rows: any[] = [];
      document.querySelectorAll('[data-code-scroll]').forEach((el, i) => rows.push({ i, sw: el.scrollWidth, cw: el.clientWidth }));
      return rows;
    });
    await page.goto('http://127.0.0.1:3023/portfolio', { waitUntil: 'networkidle' });
    out[`pf${w}`] = await page.evaluate(() => {
      const el = [...document.querySelectorAll('h2,h3')].find(h => h.textContent?.includes('手書きアニメーション'));
      if (!el) return null;
      const range = document.createRange(); range.selectNodeContents(el);
      const tops = [...new Set([...range.getClientRects()].map(x => Math.round(x.top)))];
      return { fs: getComputedStyle(el).fontSize, width: Math.round(el.getBoundingClientRect().width), lines: tops };
    });
  }
  writeFileSync('/tmp/measure-out.json', JSON.stringify(out, null, 1));
});
