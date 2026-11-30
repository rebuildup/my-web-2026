import { chromium } from '@playwright/test';
const routes = ['/', '/portfolio', '/about', '/now', '/stack', '/links', '/commission', '/contact', '/tools', '/keyboard', '/design-system', '/projects/dotfiles'];
const b = await chromium.launch();
for (const r of routes) {
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  try {
    await p.goto('http://localhost:3012' + r, { waitUntil: 'networkidle', timeout: 20000 });
    await p.waitForTimeout(600);
    const res = await p.evaluate(() => {
      const plan = document.querySelector('[data-floor-plan]')?.getBoundingClientRect();
      if (!plan) return null;
      // find elements whose rect intersects plan rect and are not the plan itself
      const hits = [];
      document.querySelectorAll('h1,h2,h3,p,a,span,div,img').forEach(el => {
        const rc = el.getBoundingClientRect();
        if (rc.width === 0 || rc.height === 0) return;
        const overlap = !(rc.right < plan.left || rc.left > plan.right || rc.bottom < plan.top || rc.top > plan.bottom);
        if (overlap && !el.closest('[data-floor-plan]')) {
          const txt = (el.textContent || '').trim().slice(0, 40);
          if (txt) hits.push(`${el.tagName}:${txt}`);
        }
      });
      return hits.slice(0, 5);
    });
    console.log(r, JSON.stringify(res));
  } catch (e) { console.log(r, 'ERR', e.message.slice(0, 80)); }
  await p.close();
}
await b.close();
