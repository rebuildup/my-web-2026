import { chromium } from '@playwright/test';
const routes = ['/', '/portfolio', '/activity', '/contact'];
const ports = { a: 3010, b: 3011, c: 3012 };
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
for (const [k, port] of Object.entries(ports)) {
  for (const r of routes) {
    await p.goto(`http://localhost:${port}${r}`, { waitUntil: 'networkidle', timeout: 90000 });
    const deny = p.locator('[data-testid="analytics-consent-deny"]');
    if (await deny.count()) { try { await deny.first().click({ timeout: 1500 }); } catch {} }
    await p.waitForTimeout(1200);
    const res = await p.evaluate(() => {
      const out = { hscroll: document.documentElement.scrollWidth > window.innerWidth + 2, broken: 0, issues: [] };
      document.querySelectorAll('img').forEach(el => { if (el.complete && el.naturalWidth === 0) out.broken++; });
      document.querySelectorAll('body *').forEach(el => {
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0 || getComputedStyle(el).position === 'fixed') return;
        if (r.right > window.innerWidth + 4 && r.left < window.innerWidth) {
          let anc = el, clipped = false;
          while (anc && anc !== document.body) { const ox = getComputedStyle(anc).overflowX; if (ox === 'hidden' || ox === 'clip') { clipped = true; break; } anc = anc.parentElement; }
          if (!clipped && out.issues.length < 5) out.issues.push(`${el.tagName} right=${Math.round(r.right)}`);
        }
      });
      return out;
    });
    console.log(k, r, 'hscroll=' + res.hscroll, 'brokenImg=' + res.broken, res.issues.length ? JSON.stringify(res.issues) : 'clean');
  }
}
await b.close();
