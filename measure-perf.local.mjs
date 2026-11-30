// Local evidence helper (untracked): measure LCP/CLS on a route via
// PerformanceObserver. Issue #1266 — same-condition perf observation.
// usage: node measure-perf.local.mjs <base> <route> [mobile]
import { chromium } from '@playwright/test';
const [base, route, viewportName] = process.argv.slice(2);
const vp = viewportName === 'mobile'
	? { width: 390, height: 844 }
	: { width: 1440, height: 900 };
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu'] });
const context = await browser.newContext({ viewport: vp });
await context.addInitScript(() => {
	try { window.localStorage.setItem('my-web-2026:analytics-consent', 'denied'); } catch {}
	window.__lcp = 0;
	window.__cls = 0;
	try {
		new PerformanceObserver((list) => {
			for (const e of list.getEntries()) window.__lcp = e.startTime;
		}).observe({ type: 'largest-contentful-paint', buffered: true });
		new PerformanceObserver((list) => {
			for (const e of list.getEntries()) {
				if (!e.hadRecentInput) window.__cls += e.value;
			}
		}).observe({ type: 'layout-shift', buffered: true });
	} catch {}
});
const page = await context.newPage();
await page.goto(`${base}${route}`, { waitUntil: 'domcontentloaded', timeout: 120000 });
await page.waitForLoadState('networkidle', { timeout: 60000 }).catch(() => {});
// scroll the full page once so lazy content and shifts settle
const height = await page.evaluate(() => document.documentElement.scrollHeight).catch(() => 20000);
for (let y = 0; y < height; y += 800) {
	await page.evaluate((yy) => window.scrollTo(0, yy), y);
	await page.waitForTimeout(120);
}
await page.waitForTimeout(1500);
const metrics = await page.evaluate(() => ({
	lcp: Math.round(window.__lcp),
	cls: Number(window.__cls.toFixed(4)),
}));
console.log(JSON.stringify({ base, route, viewport: viewportName ?? 'desktop', height, ...metrics }));
await browser.close();
