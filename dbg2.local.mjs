import { chromium } from '@playwright/test';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto('http://localhost:3011/', { waitUntil: 'networkidle', timeout: 90000 });
await p.waitForTimeout(3000);
const r = await p.evaluate(() => {
  const out = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT);
  let n; let count = 0;
  while ((n = walker.nextNode()) && count < 10) {
    const html = n.outerHTML;
    if (html.includes('spatial-') && !html.includes('spatial-') === false) {}
    if (n.children.length === 0 && (n.getAttribute('src')||'').includes('spatial-')) { out.push(n.tagName+':'+n.getAttribute('src')); count++; }
  }
  // simpler: find any element whose outerHTML contains spatial- and report tag+snippet
  const res = [];
  document.querySelectorAll('*').forEach(el => {
    if (res.length >= 8) return;
    if (el.children.length === 0 && (el.textContent||'').includes('spatial-')) res.push(el.tagName);
    const src = el.getAttribute && el.getAttribute('src');
    if (src && src.includes('spatial-')) res.push(el.tagName+'#'+src.slice(0,60));
  });
  return res;
});
console.log(JSON.stringify(r));
await b.close();
