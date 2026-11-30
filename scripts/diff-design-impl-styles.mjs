#!/usr/bin/env node
/**
 * Design-vs-implementation computed-style diff harness (Issue #1391).
 *
 * The #1386 poster-plate rebuild was reviewed against the #1379
 * spatial studies and rejected for visual divergence that screenshots
 * alone kept re-litigating. This script makes the comparison
 * MECHANICAL: it loads a design mockup (`poster-plate/*.html`, the
 * spec) and the corresponding implementation route in the same
 * viewport, then compares COMPUTED styles — bounding rect, font
 * size, colours, spacing — for a declared set of matched probes.
 *
 * Usage:
 *   node scripts/diff-design-impl-styles.mjs \
 *     --base http://localhost:3120 \
 *     [--viewport 1440x900] [--json out.json] [--md out.md]
 *
 * The design side is always the poster-plate study under
 * `docs/verification/design/1379-spatial/poster-plate/` loaded with
 * `?static=1` (the studies' reveal classes forced to their final
 * state — the #1386 comparison images hid content behind pending
 * `.rv` states). The implementation side is the dev server; run it
 * with `MY_WEB_2026_DATA_SOURCE=production-readonly` so the pages
 * carry real data (pnpm dev:production-data -- --port 3120).
 *
 * A probe is { name, design, impl, props? }: `design`/`impl` are
 * selectors; `props` is the computed-style list to compare (rect is
 * always compared). `impl: null` marks a design element the
 * implementation is expected NOT to have — reported as MISSING,
 * which is itself a fidelity finding.
 */

import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..');
const STUDY = join(ROOT, 'docs/verification/design/1379-spatial/poster-plate');

const args = Object.fromEntries(
	process.argv.slice(2).reduce((acc, cur, i, arr) => {
		if (cur.startsWith('--')) acc.push([cur.slice(2), arr[i + 1] ?? '']);
		return acc;
	}, []),
);
const BASE = args.base ?? 'http://localhost:3120';
const VIEWPORT = (args.viewport ?? '1440x900').split('x').map(Number);
const JSON_OUT = args.json ?? null;
const MD_OUT = args.md ?? null;

/* ------------------------------------------------------------------ */
/* Probe tables                                                        */
/* ------------------------------------------------------------------ */

const RECT_TOLERANCE = 4; // px — sub-pixel/layout jitter
const NUMERIC_TOLERANCE = 0.02; // relative, for rem/px-normalised values

const PROPS = [
	'fontSize',
	'fontFamily',
	'fontWeight',
	'lineHeight',
	'letterSpacing',
	'color',
	'backgroundColor',
	'paddingTop',
	'paddingBottom',
	'paddingLeft',
	'paddingRight',
	'marginTop',
	'marginBottom',
	'gap',
	'width',
	'height',
	'borderRadius',
	'objectFit',
	'transform',
	'writingMode',
];

const HOME_PROBES = [
	// Hero print decorations — the "key visual" the review found shrunk.
	{ name: 'hero/sun', design: '.s-hero .sun', impl: '[data-poster-sun]' },
	{ name: 'hero/ring', design: '.s-hero .ring', impl: '[data-poster-ring]' },
	{ name: 'hero/sitemark', design: '.s-hero .sitemark', impl: '[data-section="hero"] h1 svg' },
	{
		name: 'hero/vtitle',
		design: '.s-hero .vtitle',
		impl: null,
	},
	{
		name: 'hero/lede',
		design: '.s-hero .lede .p',
		impl: '[data-testid="home-hero-lead"]',
		props: ['fontSize', 'lineHeight', 'color', 'maxWidth'],
	},
	{
		name: 'hero/meta',
		design: '.s-hero .meta',
		impl: '[data-testid="home-hero"] .mono\\:uppercase, [data-section="hero"] nav',
	},
	{
		name: 'hero/bleed-plate',
		design: '.s-hero .bleed-plate .plate',
		impl: '[data-section="hero"] [data-spatial-plate]',
	},
	{
		name: 'hero/ticker',
		design: '.s-hero .hero-strip',
		impl: '[data-spatial-ticker]',
	},
	// Evidence plates.
	{
		name: 'works/first-plate',
		design: '.s-works .grid .plate',
		impl: '[data-section="works"] [data-spatial-plate]',
	},
	{
		name: 'works/plate-img',
		design: '.s-works .grid .plate img',
		impl: '[data-section="works"] [data-spatial-plate] img',
		props: ['width', 'height', 'objectFit', 'objectPosition'],
	},
	// Stat well.
	{
		name: 'now/well',
		design: '.s-now .well',
		impl: null,
	},
	{
		name: 'now/stat-num',
		design: '.s-now .well .cell .n',
		impl: null,
	},
	// Specimen strip.
	{
		name: 'tools/strip',
		design: '.s-tools .strip',
		impl: null,
	},
	{
		name: 'tools/item-img',
		design: '.s-tools .strip .item img',
		impl: null,
	},
	// Facet chips.
	{
		name: 'explore/chip',
		design: '.s-explore .chips .chip',
		impl: '[data-facet-chip]',
	},
	// Closing field.
	{
		name: 'close/section',
		design: '.s-close',
		impl: '[data-station="H.06"]',
		props: ['backgroundColor', 'color'],
	},
	{
		name: 'close/big-title',
		design: '.s-close .big',
		impl: '[data-station="H.06"] h2',
		props: ['fontSize', 'fontWeight', 'lineHeight', 'color'],
	},
];

const PORTFOLIO_PROBES = [
	{ name: 'hero/sun', design: '.s-hero .sun', impl: '[data-poster-sun]' },
	{ name: 'hero/ring', design: '.s-hero .ring', impl: '[data-poster-ring]' },
	{
		name: 'hero/title',
		design: '.s-hero .vtitle, .s-hero h1',
		impl: '#portfolio-heading',
		props: ['fontSize', 'fontWeight', 'lineHeight'],
	},
	{
		name: 'hero/lede',
		design: '.s-hero .lede .p',
		impl: '#portfolio-hero p',
	},
	{
		name: 'hero/featured-plate',
		design: '.s-hero .feat, .s-hero .plate',
		impl: '#portfolio-hero [data-spatial-plate]',
	},
	{
		name: 'ledger/row',
		design: '.s-ledger .row, .s-index .row',
		impl: '#portfolio-list a, #portfolio-list [data-archive-row]',
	},
	{
		name: 'close/section',
		design: '.s-close',
		impl: '[data-station="P.07"]',
		props: ['backgroundColor', 'color'],
	},
];

/* ------------------------------------------------------------------ */
/* Measurement                                                         */
/* ------------------------------------------------------------------ */

async function measure(page, selector) {
	return page.evaluate((sel) => {
		const el = document.querySelector(sel);
		if (!el) return null;
		const rect = el.getBoundingClientRect();
		const cs = getComputedStyle(el);
		const out = {
			rect: {
				x: Math.round(rect.x * 10) / 10,
				y: Math.round(rect.y * 10) / 10,
				w: Math.round(rect.width * 10) / 10,
				h: Math.round(rect.height * 10) / 10,
			},
			props: {},
		};
		for (const p of [
			'fontSize',
			'fontFamily',
			'fontWeight',
			'lineHeight',
			'letterSpacing',
			'color',
			'backgroundColor',
			'paddingTop',
			'paddingBottom',
			'paddingLeft',
			'paddingRight',
			'marginTop',
			'marginBottom',
			'gap',
			'width',
			'height',
			'borderRadius',
			'objectFit',
			'objectPosition',
			'transform',
			'writingMode',
			'maxWidth',
		]) {
			out.props[p] = cs[p];
		}
		return out;
	}, selector);
}

async function pageMetrics(page) {
	return page.evaluate(() => {
		const vh = window.innerHeight;
		const sections = [...document.querySelectorAll('section, [data-spatial-section]')];
		const fieldAreas = [];
		for (const el of document.querySelectorAll('body *')) {
			const cs = getComputedStyle(el);
			const bg = cs.backgroundColor;
			if (bg && bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent') {
				const r = el.getBoundingClientRect();
				if (r.height > vh * 0.5 && r.width > window.innerWidth * 0.8) {
					fieldAreas.push({ bg, h: Math.round(r.height) });
				}
			}
		}
		return {
			scrollHeight: document.documentElement.scrollHeight,
			sectionCount: sections.length,
			imgCount: document.querySelectorAll('img').length,
			plateCount: document.querySelectorAll('[data-spatial-plate], .plate').length,
			largeFieldBands: fieldAreas.slice(0, 12),
		};
	});
}

function diffValue(prop, a, b) {
	if (a === b) return { same: true };
	// Numeric px/rem compare
	const na = parseFloat(a);
	const nb = parseFloat(b);
	if (!Number.isNaN(na) && !Number.isNaN(nb) && /px|rem|em|%/.test(a) && /px|rem|em|%/.test(b)) {
		// normalise rem→px at 16px root for rough compare
		const norm = (v) => (v.endsWith('rem') ? parseFloat(v) * 16 : parseFloat(v));
		const da = norm(a);
		const db = norm(b);
		const tol = Math.max(RECT_TOLERANCE, Math.abs(db) * NUMERIC_TOLERANCE);
		return { same: Math.abs(da - db) <= tol, delta: Math.round((da - db) * 10) / 10 };
	}
	return { same: false, delta: null };
}

async function runPair(browser, name, designFile, implPath, probes) {
	const page = await browser.newPage({ viewport: { width: VIEWPORT[0], height: VIEWPORT[1] } });
	const results = { pair: name, probes: [], metrics: {} };
	try {
		await page.goto(`file://${join(STUDY, designFile)}?static=1`, { waitUntil: 'networkidle' });
		await page.evaluate(() => document.fonts.ready);
		results.metrics.design = await pageMetrics(page);
		const designMeasures = {};
		for (const p of probes) {
			designMeasures[p.name] = p.design ? await measure(page, p.design) : null;
		}
		await page.goto(`${BASE}${implPath}`, { waitUntil: 'networkidle' });
		await page.evaluate(() => document.fonts.ready);
		await page.waitForTimeout(600); // hydration + reveal settle
		results.metrics.impl = await pageMetrics(page);
		for (const p of probes) {
			const impl = p.impl ? await measure(page, p.impl) : null;
			const d = designMeasures[p.name];
			const row = { name: p.name, design: d, impl, diffs: [] };
			if (p.impl === null) {
				row.status = d ? 'MISSING-IN-IMPL' : 'absent-both';
			} else if (!d) {
				row.status = 'design-selector-miss';
			} else if (!impl) {
				row.status = 'IMPL-MISSING';
			} else {
				// rect compare
				for (const k of ['w', 'h', 'x', 'y']) {
					const dv = d.rect[k];
					const iv = impl.rect[k];
					if (Math.abs(dv - iv) > RECT_TOLERANCE && !(k === 'y' && Math.abs(dv - iv) > 400)) {
						row.diffs.push({
							prop: `rect.${k}`,
							design: dv,
							impl: iv,
							delta: Math.round((iv - dv) * 10) / 10,
						});
					}
				}
				for (const prop of PROPS) {
					const dv = d.props[prop];
					const iv = impl.props[prop];
					if (dv === undefined || iv === undefined) continue;
					const cmp = diffValue(prop, dv, iv);
					if (!cmp.same) {
						row.diffs.push({ prop, design: dv, impl: iv, delta: cmp.delta });
					}
				}
				row.status = row.diffs.length === 0 ? 'match' : 'diff';
			}
			results.probes.push(row);
		}
	} finally {
		await page.close();
	}
	return results;
}

/* ------------------------------------------------------------------ */

const browser = await chromium.launch();
const all = [];
all.push(await runPair(browser, 'home', 'home.html', '/', HOME_PROBES));
all.push(await runPair(browser, 'portfolio', 'portfolio.html', '/portfolio', PORTFOLIO_PROBES));
await browser.close();

// Report
const lines = [];
lines.push(`# Design ↔ implementation computed-style diff`);
lines.push(`viewport ${VIEWPORT[0]}×${VIEWPORT[1]} · base ${BASE}`);
lines.push('');
for (const pair of all) {
	lines.push(`## ${pair.pair}`);
	lines.push('');
	lines.push('| probe | status | diffs |');
	lines.push('|---|---|---|');
	for (const p of pair.probes) {
		const diffText = p.diffs
			.slice(0, 6)
			.map(
				(d) =>
					`${d.prop}: ${d.design} → ${d.impl}${d.delta != null ? ` (${d.delta > 0 ? '+' : ''}${d.delta})` : ''}`,
			)
			.join('; ');
		lines.push(`| ${p.name} | ${p.status} | ${diffText || '—'} |`);
	}
	lines.push('');
	lines.push('metrics: ' + JSON.stringify(pair.metrics));
	lines.push('');
}
const report = lines.join('\n');
console.log(report);
if (MD_OUT) writeFileSync(MD_OUT, report);
if (JSON_OUT) writeFileSync(JSON_OUT, JSON.stringify(all, null, 2));
