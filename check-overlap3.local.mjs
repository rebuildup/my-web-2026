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
      const hits = [];
      document.querySelectorAll('h1,h2,h3,h4,p,a,img,figcaption,li').forEach(el => {
        if (el.closest('[data-floor-plan]')) return;
        const rc = el.getBoundingClientRect();
        if (rc.width === 0 || rc.height === 0) return;
        const overlap = !(rc.right < plan.left || rc.left > plan.right || rc.bottom < plan.top || rc.top > plan.bottom);
        if (overlap) {
          const txt = (el.textContent || el.alt || '').trim().slice(0, 50);
          hits.push(`${el.tagName}:${txt}`);
        }
      });
      return hits.slice(0, 6);
    });
    console.log(r, JSON.stringify(res));
  } catch (e) { console.log(r, 'ERR', e.message.slice(0, 80)); }
  await p.close();
}
await b.close();
