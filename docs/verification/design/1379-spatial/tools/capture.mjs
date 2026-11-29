import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
// 1379 capture helper — screenshots + checks + video for spatial-direction studies.
// Run from repo root of the 1379 worktree with node >= 20.
//   node docs/verification/design/1379-spatial/tools/capture.mjs shots
//   node docs/verification/design/1379-spatial/tools/capture.mjs checks
//   node docs/verification/design/1379-spatial/tools/capture.mjs video <html> <out.webm> [seconds]
import { chromium } from '/Users/rebui/work/my-web-2026-1266v3/node_modules/.pnpm/playwright@1.63.0/node_modules/playwright/index.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..');
const FILE = (p) => `file://${join(ROOT, p)}`;

const PAGES = [
	['field-ledger/home.html', 'field-ledger/home-composition.png'],
	['field-ledger/portfolio.html', 'field-ledger/portfolio-composition.png'],
	['poster-plate/home.html', 'poster-plate/home-composition.png'],
	['poster-plate/portfolio.html', 'poster-plate/portfolio-composition.png'],
];

async function shots() {
	const browser = await chromium.launch();
	for (const [src, out] of PAGES) {
		const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
		await page.goto(`${FILE(src)}?static=1`, { waitUntil: 'networkidle' });
		await page.evaluate(() => document.fonts.ready);
		await page.waitForTimeout(400);
		const dest = join(ROOT, out);
		mkdirSync(dirname(dest), { recursive: true });
		await page.screenshot({ path: dest, fullPage: true });
		const h = await page.evaluate(() => document.documentElement.scrollHeight);
		console.log('shot', out, 'height=', h);
		await page.close();
	}
	await browser.close();
}

// Programmatic checks: horizontal overflow, off-canvas elements, text overflow.
async function checks() {
	const browser = await chromium.launch();
	const report = {};
	for (const [src] of PAGES) {
		const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
		await page.goto(`${FILE(src)}?static=1`, { waitUntil: 'networkidle' });
		await page.evaluate(() => document.fonts.ready);
		const res = await page.evaluate(() => {
			const out = { hOverflow: [], offCanvas: [], textClip: [], plateTextOverlap: [] };
			const vw = document.documentElement.clientWidth;
			// 1. elements wider than viewport or sticking out horizontally
			for (const el of document.querySelectorAll('body *')) {
				const r = el.getBoundingClientRect();
				if (r.width === 0 || r.height === 0) continue;
				if (r.right > vw + 2 || r.left < -2) {
					// ignore intentional full-bleed decorations marked .field/.perf/.grain/.hero-strip/.edge/.spine
					if (
						el.closest(
							'.field,.perf,.grain,.hero-strip,.edge,.spine,.ticker,.strip,.film,.ribbon,.chips,.row2,.grid',
						)
					)
						continue;
					out.offCanvas.push(
						`${el.tagName}.${el.className && el.className.baseVal !== undefined ? '' : el.className} right=${Math.round(r.right)} left=${Math.round(r.left)} text=${(el.textContent || '').slice(0, 40)}`,
					);
				}
			}
			// 2. text clipping: element scrollWidth > clientWidth on text blocks
			for (const el of document.querySelectorAll(
				'.h,.p,.lede,.cap,.t,.d,.ft,.fn,.big,.vtitle,.lab,.no,.ct,.gt,.cell .l,.cell .d,.lrow .t,.lrow .d,.lrow .m',
			)) {
				if (el.scrollWidth > el.clientWidth + 2 && getComputedStyle(el).overflow !== 'visible') {
					out.textClip.push(`${el.className} "${(el.textContent || '').slice(0, 50)}"`);
				}
			}
			// 3. plate caption overlap: .cap bottom vs next sibling — skip, rely on vision
			return out;
		});
		report[src] = res;
		console.log(
			'check',
			src,
			JSON.stringify({ off: res.offCanvas.length, clip: res.textClip.length }),
		);
		if (res.offCanvas.length) console.log('  offCanvas:', res.offCanvas.slice(0, 12));
		if (res.textClip.length) console.log('  textClip:', res.textClip.slice(0, 12));
		await page.close();
	}
	writeFileSync(join(ROOT, 'checks.json'), JSON.stringify(report, null, 2));
	await browser.close();
}

// Scroll frames for storyboards: capture viewport at given scroll fractions.
async function frames(src, tag, fracs, live) {
	const browser = await chromium.launch();
	const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
	await page.goto(FILE(src) + (live ? '' : '?static=1'), { waitUntil: 'networkidle' });
	await page.evaluate(() => document.fonts.ready);
	const h = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
	for (const f of fracs) {
		await page.evaluate((y) => scrollTo(0, y), Math.round(h * f));
		await page.waitForTimeout(250);
		const dest = join(ROOT, tag, `f${String(Math.round(f * 100)).padStart(2, '0')}.png`);
		mkdirSync(dirname(dest), { recursive: true });
		await page.screenshot({ path: dest });
	}
	console.log('frames', tag, 'pageScrollHeight=', h + 900);
	await browser.close();
}

// Video: record a motion study page for N seconds.
async function video(src, out, seconds = 8) {
	const browser = await chromium.launch();
	const ctx = await browser.newContext({
		viewport: { width: 1440, height: 900 },
		recordVideo: { dir: join(ROOT, '.video-tmp'), size: { width: 1440, height: 900 } },
	});
	const page = await ctx.newPage();
	await page.goto(FILE(src), { waitUntil: 'networkidle' });
	await page.waitForTimeout(600);
	// drive scroll if the page exposes window.__drive
	await page.evaluate(async (secs) => {
		const t0 = performance.now();
		while (performance.now() - t0 < secs * 1000) {
			if (window.__drive) window.__drive((performance.now() - t0) / 1000);
			await new Promise((r) => setTimeout(r, 50));
		}
	}, seconds);
	await ctx.close();
	await browser.close();
	// find the webm
	const { readdirSync, renameSync } = await import('node:fs');
	const tmp = join(ROOT, '.video-tmp');
	const vids = readdirSync(tmp).filter((f) => f.endsWith('.webm'));
	if (!vids.length) {
		console.log('no video');
		return;
	}
	const srcv = join(tmp, vids[vids.length - 1]);
	const dest = join(ROOT, out);
	mkdirSync(dirname(dest), { recursive: true });
	renameSync(srcv, dest);
	console.log('video ->', out);
}

const cmd = process.argv[2];
if (cmd === 'shots') await shots();
else if (cmd === 'checks') await checks();
else if (cmd === 'frames')
	await frames(
		process.argv[3],
		process.argv[4],
		(process.argv[5] || '0,.15,.3,.45,.6,.75,.9,1').split(',').map(Number),
		process.argv[6] === 'live',
	);
else if (cmd === 'video')
	await video(process.argv[3], process.argv[4], Number(process.argv[5] || 8));
else
	console.log(
		'usage: capture.mjs shots|checks|frames <src> <tag> [fracs]|video <src> <out> [secs]',
	);
