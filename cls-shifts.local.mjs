import { chromium } from '@playwright/test';
const port = process.argv[2] ?? '3011';
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu'] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.addInitScript(() => {
	try { localStorage.setItem('my-web-2026:analytics-consent', 'denied'); } catch {}
	window.__cls = 0;
	window.__shifts = [];
	new PerformanceObserver((l) => {
		for (const e of l.getEntries()) {
			if (e.hadRecentInput) continue;
			window.__cls += e.value;
			window.__shifts.push({
				v: +e.value.toFixed(4),
				t: Math.round(e.startTime),
				src: (e.sources || []).map((s) => {
					const n = s.node;
					if (!n) return '?';
					const cls = (n.className || '').toString().slice(0, 60);
					return `${n.tagName}.${cls}`;
				}).join('|'),
			});
		}
	}).observe({ type: 'layout-shift', buffered: true });
});
const p = await ctx.newPage();
await p.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'domcontentloaded', timeout: 120000 });
await p.waitForLoadState('networkidle', { timeout: 60000 }).catch(() => {});
const h = await p.evaluate(() => document.documentElement.scrollHeight);
for (let y = 0; y < h; y += 800) {
	await p.evaluate((yy) => window.scrollTo(0, yy), y);
	await p.waitForTimeout(120);
}
await p.waitForTimeout(1500);
const r = await p.evaluate(() => ({
	cls: +window.__cls.toFixed(4),
	n: window.__shifts.length,
	top: window.__shifts.sort((a, b) => b.v - a.v).slice(0, 8),
}));
console.log(JSON.stringify(r, null, 1));
await browser.close();
