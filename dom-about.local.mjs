import { chromium } from '@playwright/test';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
for (const port of [3010,3011,3012]) {
  await p.goto(`http://localhost:${port}/about`, { waitUntil: 'domcontentloaded' });
  await p.waitForTimeout(2500);
  const r = await p.evaluate(() => {
    const main = document.querySelector('main');
    if (!main) return 'NO MAIN';
    const lines = [];
    const walk = (el, d) => {
      if (d > 5 || lines.length > 80) return;
      const rect = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      if (rect.height === 0 && el.children.length === 0) return;
      lines.push(`${'  '.repeat(d)}<${el.tagName.toLowerCase()}> y=${Math.round(rect.top)} h=${Math.round(rect.height)} w=${Math.round(rect.width)} ${cs.display}${cs.position==='absolute'?' abs':''}`);
      for (const c of el.children) walk(c, d + 1);
    };
    walk(main, 0);
    return lines.join('\n');
  });
  console.log(`\n===== PORT ${port} =====\n${r}`);
}
await b.close();
