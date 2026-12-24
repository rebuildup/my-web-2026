#!/usr/bin/env node
/**
 * layout-audit-check — quantitative grid gates for the public pages
 * (Issue #300).
 *
 * Prints one JSON object per page/viewport and exits 1 when a gate fails;
 * screenshots are taken outside the tree, so this is the measurement only.
 * Gates:
 *
 *   1. no horizontal overflow (scrollWidth - clientWidth <= 1)
 *   2. every section title (h2) lands on ONE of the two documented
 *      key lines (Issue #1657): the reading measure or the page
 *      canvas, both `min(<measure>, calc(100% - var(--gutter) * 2))`.
 *      At 1280 the reading measure draws its content at x=240 and the
 *      page canvas at x=128; at 390 both are x=16; at 768..1023 the
 *      gutter is 24. The pre-#1657 gate asserted x=160 — the
 *      max-width-plus-padding coordinate the owner rejected, which is
 *      why a page could "pass" while sitting a gutter right of Home.
 *      h1 is NOT part of the x-assert — the rail-first page heroes
 *      keep the mark/lead composition, so the h1 x is page-owned;
 *      h1 is covered by the line-break gates below.
 *   3. no Japanese mid-word line break: a line must not end in a
 *      katakana run (including the prolonged sound mark ー and the
 *      small-kana block) while the next line continues katakana, and
 *      no line may START with small kana (行頭禁則) — checked by
 *      walking text-node line boxes of h1/h2 and long paragraphs.
 *      The continuation test runs on RAW line edges: a space at the
 *      boundary (a legitimate break like 「テスト アプリ」) suppresses
 *      the verdict, so space breaks never read as mid-word breaks.
 *   4. no 1–3 character orphan last line in body paragraphs / h1
 *   5. nav labels (desktop strip) render on one line each
 *
 * Usage:
 *   node scripts/layout/audit-check.mjs [baseUrl]
 */
import { chromium } from '@playwright/test';
import { isLoopbackOrigin } from '../lib/runtime/measure/loopback.mjs';
import { keyLinesFor, PAGES } from './key-lines.mjs';

const base = process.argv[2] || 'http://localhost:15907';

// A measurement that walks a non-loopback origin is measuring somebody
// else's deployment: the key lines it reports would be read as this
// tree's, and the numbers in the verification documents would describe a
// build nobody in this session produced. `isLoopbackOrigin` is the shared
// rule (`scripts/lib/runtime/measure/loopback.mjs`, Issue #1619), so this
// script cannot grow a second definition of "local".
if (!isLoopbackOrigin(base)) {
	console.error(
		`layout-audit-check: refusing a non-loopback origin (${base}) — this measurement describes THIS tree, so point it at a local preview`,
	);
	process.exit(2);
}

// The widths the owner reviews (Issue #1551 proof): PC 1280 and 1440, SP 390.
// 375 stays because the long-standing SP regression set was captured there and
// the 390/375 pair catches a gutter that only shifts at one of the two.
const VIEWPORTS = [
	{ name: '1280', width: 1280, height: 900 },
	{ name: '1440', width: 1440, height: 900 },
	{ name: '390', width: 390, height: 844 },
	{ name: '375', width: 375, height: 812 },
];

const browser = await chromium.launch();
let failures = 0;

for (const vp of VIEWPORTS) {
	const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
	for (const subject of PAGES) {
		const path = subject.path;
		const url = base + path;
		// `page.goto` resolves even for 404/500 responses — a missing
		// page must never pass the audit or be counted as a capture.
		const response = await page.goto(url, { waitUntil: 'networkidle' });
		if (!response || !response.ok()) {
			const status = response ? response.status() : 'no response';
			throw new Error(
				`layout-audit-check: GET ${url} returned status ${status} (expected 200) — refusing to audit a non-OK page`,
			);
		}
		await page.evaluate(() => document.fonts.ready);
		await page.waitForTimeout(300);
		const r = await page.evaluate((vw) => {
			// Group every CHARACTER box by its line, across text nodes.
			//
			// Two things made the previous per-node version lie:
			//   - a heading whose glyphs are individual `<span>`s (the Home
			//     hero types its title letter by letter) gave one text node
			//     per glyph, so "the last line" was a single character and
			//     「時間を溶かしています🫠」 was reported as a 1-char orphan
			//     that does not exist on screen;
			//   - a surrogate pair (🫠 is two UTF-16 units) split mid-glyph,
			//     producing an empty or stale rect.
			// Walking code points and grouping by `top` fixes both, and the
			// grouping is what "a line of text" actually means.
			const lineTexts = (el) => {
				const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
				const chars = [];
				for (let node = walker.nextNode(); node; node = walker.nextNode()) {
					const text = node.textContent;
					const range = document.createRange();
					let units = 0;
					for (const ch of text) {
						const from = units;
						units += ch.length;
						range.setStart(node, from);
						range.setEnd(node, units);
						const rect = range.getBoundingClientRect();
						if (rect.width === 0 && rect.height === 0) continue;
						chars.push({ ch, top: rect.top });
					}
				}
				const lines = [];
				let current = '';
				let lastTop = null;
				for (const { ch, top } of chars) {
					if (lastTop !== null && Math.abs(top - lastTop) > 2) {
						lines.push(current);
						current = '';
					}
					current += ch;
					lastTop = top;
				}
				if (current) lines.push(current);
				return lines;
			};
			// Katakana run INCLUDING the prolonged sound mark (U+30FC)
			// and the small-kana block (ァ-ヶ covers small katakana).
			// Without ー the flagship base violation
			// 「プラットフォ|ームの状態」 slipped through: line 1 ended
			// in フ, line 2 started in ー (outside [ァ-ヶ]).
			const kata = /[ァ-ヶー]/;
			// 行頭禁則: a line must never START with small kana,
			// either script — independent of what line 1 ends with.
			const smallKanaLineStart = /^[ぁぃぅぇぉっゃゅょゎゕゖァィゥェォッャュョヮ]/;
			const noteBadBreaks = (el, lines, out) => {
				for (let i = 0; i < lines.length - 1; i++) {
					// RAW (untrimmed) line edges drive the katakana
					// continuation test: a legitimate break at a space
					// (「テスト アプリ」) leaves a space at the boundary, and
					// that space must suppress the mid-word verdict —
					// trimming first made the space vanish, so a
					// space-break read as a katakana run continuing across
					// the line break. The small-kana line-start check keeps
					// the trimmed start, so leading whitespace never masks
					// 行頭禁則.
					const rawEnd = lines[i];
					const rawStart = lines[i + 1];
					const a = rawEnd.trimEnd();
					const c = rawStart.trimStart();
					const continuesKatakana = kata.test(rawEnd.slice(-1)) && kata.test(rawStart.slice(0, 1));
					if (continuesKatakana || smallKanaLineStart.test(c)) {
						out.badBreaks.push({
							where: el.textContent.slice(0, 24),
							at: i,
							a: a.slice(-6),
							c: c.slice(0, 6),
						});
					}
				}
			};
			const round2 = (n) => Math.round(n * 100) / 100;
			const out = {
				overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
				titles: [],
				contentXs: [],
				badBreaks: [],
				orphans: [],
				navLines: [],
			};
			for (const h of document.querySelectorAll('h1, h2')) {
				const rect = h.getBoundingClientRect();
				// Skip only the VISUALLY HIDDEN heading (the 1x1 sr-only box a
				// page renders so a landmark has a name). The previous rule was
				// `width < 100`, which also dropped a real, narrow section
				// title — a `143px` heading was measured, a `80px` one was
				// not, and the difference was the title's LENGTH rather than
				// its visibility. A hidden box has neither axis to speak of.
				if (rect.width <= 1 || rect.height <= 1) continue;
				const lines = lineTexts(h);
				out.titles.push({
					tag: h.tagName,
					t: h.textContent.slice(0, 24),
					x: Math.round(rect.x),
					w: Math.round(rect.width),
					lines,
				});
				noteBadBreaks(h, lines, out);
				// content-span left edge: the header cluster's parent
				// grid (the spread rule) and its second child.
				const header = h.closest('header');
				const grid = header ? header.parentElement : null;
				if (grid && getComputedStyle(grid).display === 'grid') {
					const content = grid.children[1];
					if (content && content !== header) {
						out.contentXs.push(round2(content.getBoundingClientRect().x));
					}
				}
			}
			for (const el of document.querySelectorAll('h1, p')) {
				const text = (el.textContent || '').trim();
				if (el.tagName !== 'H1' && text.length < 60) continue;
				// Orphan detection works on trimmed lines (a 1–3 char
				// trimmed last line is the violation); the break check
				// needs the RAW lines so a space at a line boundary is
				// still visible to the continuation test.
				const rawLines = lineTexts(el);
				const lines = rawLines.map((s) => s.trim());
				const last = lines[lines.length - 1];
				if (lines.length > 1 && last.length > 0 && last.length <= 3) {
					out.orphans.push({ t: text.slice(0, 24), last });
				}
				noteBadBreaks(el, rawLines, out);
			}
			for (const a of document.querySelectorAll('[data-testid="public-nav-desktop"] a')) {
				const span = a.querySelector('span');
				if (!span || span.offsetParent === null) continue;
				const cs = getComputedStyle(span);
				const lines = Math.round(
					span.getBoundingClientRect().height / Number.parseFloat(cs.lineHeight),
				);
				out.navLines.push({ t: span.textContent, lines });
			}
			out.vw = vw;
			return out;
		}, vp.width);

		const problems = [];
		if (r.overflow > 1) problems.push(`overflow=${r.overflow}`);
		if (r.badBreaks.length) problems.push(`mid-word breaks=${JSON.stringify(r.badBreaks)}`);
		if (r.orphans.length) problems.push(`orphans=${JSON.stringify(r.orphans)}`);
		for (const n of r.navLines) if (n.lines > 1) problems.push(`nav wrap: ${n.t}`);
		// Issue #1657 — the two documented key lines. The expression lives in
		// `key-lines.mjs` so this measurement and the CI spec cannot drift.
		const { allowed: keyLines } = keyLinesFor(vp.width);
		const sectionTitles = r.titles.filter((t) => t.tag === 'H2');
		// The declaration is asserted in BOTH directions (see PAGES): a
		// page that lost its section titles fails instead of passing on the
		// empty set, and a page declared title-free fails if one appears
		// without the entry being updated with it.
		if (subject.sections && sectionTitles.length === 0) {
			problems.push('no section title (the entry declares sections: true)');
		}
		if (!subject.sections && sectionTitles.length > 0) {
			problems.push(
				`unexpected section title x=${sectionTitles.map((t) => t.x).join(',')} (declared title-free: ${subject.why})`,
			);
		}
		// One page may not mix the two canvases with a THIRD key line:
		// every title has to sit on a documented one.
		const offKey = sectionTitles.filter((t) => !keyLines.some((x) => Math.abs(t.x - x) <= 1));
		if (offKey.length) {
			problems.push(
				`title x off key lines ${keyLines.join('/')}: ${offKey.map((t) => t.x).join(',')}`,
			);
		}
		// Spread content spans still share ONE content-column edge — the
		// absolute value is a composition decision, not a page-level one,
		// so the gate asserts agreement instead of a pixel.
		const distinct = [...new Set(r.contentXs.map((x) => Math.round(x)))];
		if (distinct.length > 1) {
			problems.push(`content span x drift=${distinct.join(',')}`);
		}
		const status = problems.length ? 'FAIL' : 'pass';
		if (problems.length) failures++;
		console.log(`${status} ${vp.name} ${path} ${problems.join(' | ')}`);
	}
	await page.close();
}
await browser.close();
console.log(failures === 0 ? 'ALL GATES PASS' : `${failures} page/viewport gate(s) failed`);
process.exitCode = failures === 0 ? 0 : 1;
