import { chromium } from '@playwright/test';
const routes = ['/contact', '/activity'];
const ports = { a: 3010, b: 3011, c: 3012 };
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
for (const [k, port] of Object.entries(ports)) {
  for (const r of routes) {
    await p.goto(`http://localhost:${port}${r}`, { waitUntil: 'networkidle', timeout: 60000 });
    const deny = p.locator('[data-testid="analytics-consent-deny"]');
    if (await deny.count()) { try { await deny.first().click({ timeout: 2000 }); } catch {} }
    await p.waitForTimeout(1500);
    const res = await p.evaluate(() => {
      const out = { hscroll: document.documentElement.scrollWidth > window.innerWidth + 2, issues: [] };
      document.querySelectorAll('body *').forEach(el => {
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) return;
        if (getComputedStyle(el).position === 'fixed') return;
        if (r.right > window.innerWidth + 4 && r.left < window.innerWidth) {
          let anc = el, clipped = false;
          while (anc && anc !== document.body) { const ox = getComputedStyle(anc).overflowX; if (ox === 'hidden' || ox === 'clip') { clipped = true; break; } anc = anc.parentElement; }
          if (!clipped) out.issues.push(`${el.tagName} "${(el.textContent||'').slice(0,40)}" right=${Math.round(r.right)}`);
        }
      });
      out.issues = out.issues.slice(0, 8);
      return out;
    });
    console.log(k, r, 'hscroll=' + res.hscroll, res.issues.length ? JSON.stringify(res.issues) : 'clean');
  }
}
await b.close();
