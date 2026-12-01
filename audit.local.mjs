import { chromium } from '@playwright/test';
const routes = ['/', '/portfolio', '/activity', '/contact'];
const ports = { a: 3010, b: 3011, c: 3012 };
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
for (const [k, port] of Object.entries(ports)) {
  for (const r of routes) {
    await p.goto(`http://localhost:${port}${r}`, { waitUntil: 'networkidle', timeout: 60000 });
    const deny = p.locator('[data-testid="analytics-consent-deny"]');
    if (await deny.count()) { try { await deny.first().click({ timeout: 2000 }); } catch {} }
    await p.waitForTimeout(1200);
    const res = await p.evaluate(() => {
      const out = { hscroll: document.documentElement.scrollWidth > window.innerWidth + 2, issues: [] };
      // elements extending beyond right edge (excluding intentional bleeds inside overflow-hidden)
      document.querySelectorAll('body *').forEach(el => {
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) return;
        const cs = getComputedStyle(el);
        if (cs.position === 'fixed') return;
        if (r.right > window.innerWidth + 4 && r.left < window.innerWidth) {
          // intentional bleed? check ancestors for overflow hidden
          let anc = el, clipped = false;
          while (anc && anc !== document.body) { if (getComputedStyle(anc).overflowX === 'hidden' || getComputedStyle(anc).overflow === 'hidden') { clipped = true; break; } anc = anc.parentElement; }
          if (!clipped) out.issues.push(`right-overflow: ${el.tagName} "${(el.textContent||'').slice(0,40)}" right=${Math.round(r.right)}`);
        }
      });
      out.issues = out.issues.slice(0, 6);
      return out;
    });
    console.log(k, r, 'hscroll=' + res.hscroll, res.issues.length ? JSON.stringify(res.issues) : 'clean');
  }
}
await b.close();
