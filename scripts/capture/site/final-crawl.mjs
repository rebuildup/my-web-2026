#!/usr/bin/env node
/**
 * final-crawl — Issue #1293 final full-site visual crawl (status-only).
 *
 * Crawls every public URL recorded in the publication surface snapshot
 * (`docs/verification/content/publication-surface.snapshot.json`) against
 * the local preview server, in four combinations:
 *
 *   desktop 1280×900  light / dark
 *   mobile 390×844    light / dark
 *
 * Per URL and combination it asserts, from the live DOM:
 *   - HTTP status matches the expectation (200 for every URL except
 *     the token-less 500 documented in the status contract);
 *   - `scrollWidth <= clientWidth` on the document element (no
 *     horizontal overflow);
 *   - the page is not blank: at least 10 visible elements and
 *     non-trivial visible text (>= 80 chars), guarding against empty
 *     screens and renderer crashes;
 *   - no obvious fatal error marker in the DOM (`Application error`,
 *     `Unhandled Runtime Error`, Vite overlay).
 *
 * Status-only: no screenshots. Observations are written to
 * `.tmp/final-crawl-observations.json` for the record. Exit code is 1
 * when any assertion fails; the JSON is still written so a failed run
 * keeps its evidence.
 *
 * Usage:
 *   node scripts/capture/site/final-crawl.mjs [--base-url=http://127.0.0.1:4173]
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../../');
const SNAPSHOT = resolve(REPO_ROOT, 'docs/verification/content/publication-surface.snapshot.json');

const args = process.argv.slice(2);
let baseUrl = 'http://127.0.0.1:4173';
for (const arg of args) {
	if (arg.startsWith('--base-url=')) baseUrl = arg.slice('--base-url='.length);
	else throw new Error(`unknown option: ${arg}`);
}

const snapshot = JSON.parse(readFileSync(SNAPSHOT, 'utf8'));
const URLs = [...snapshot.surface.publicUrls].sort();

// Documented status-contract exceptions (scripts/_seo/status-contract.mjs):
// a token-less request to /admin/invitations/accept is expected to answer
// 500 with the not_found surface + noindex robots (an open contract
// decision recorded there). Not a rendering defect.
const EXPECTED_STATUS = new Map([['/admin/invitations/accept', 500]]);

const COMBOS = [
	{ name: 'desktop-light', width: 1280, height: 900, scheme: 'light' },
	{ name: 'desktop-dark', width: 1280, height: 900, scheme: 'dark' },
	{ name: 'mobile-light', width: 390, height: 844, scheme: 'light' },
	{ name: 'mobile-dark', width: 390, height: 844, scheme: 'dark' },
];

const FATAL_MARKERS = ['Application error', 'Unhandled Runtime Error', 'vite-error-overlay'];

const observations = [];
let violations = 0;

const { chromium } = await import('@playwright/test');
const browser = await chromium.launch({ args: ['--disable-dev-shm-usage'] });

for (const combo of COMBOS) {
	const context = await browser.newContext({
		viewport: { width: combo.width, height: combo.height },
		colorScheme: combo.scheme,
	});
	for (const path of URLs) {
		const url = baseUrl + path;
		const record = { combo: combo.name, path, url };
		// A fresh page per URL: heavy pages (tool shells embed framed
		// documents, some entries embed video) accumulate in one tab and
		// a long sequential crawl ends in "Page crashed" /
		// ERR_INSUFFICIENT_RESOURCES. A retry absorbs the transient
		// navigation races of the SPA router.
		let page = await context.newPage();
		try {
			const response = await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
			record.httpStatus = response ? response.status() : null;
			await page.waitForTimeout(100);
			const probe = await page.evaluate((markers) => {
				const doc = document.documentElement;
				const body = document.body;
				const visible = [...body.querySelectorAll('*')].filter((el) => {
					const r = el.getBoundingClientRect();
					const s = getComputedStyle(el);
					return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none';
				});
				const text = (body.innerText || '').trim();
				return {
					scrollWidth: doc.scrollWidth,
					clientWidth: doc.clientWidth,
					visibleElements: visible.length,
					textLength: text.length,
					fatalMarker:
						markers.find((m) =>
							m.startsWith('vite-')
								? !!document.querySelector(m)
								: (body.innerText || '').includes(m),
						) ?? null,
				};
			}, FATAL_MARKERS);
			Object.assign(record, probe);
			const expectedStatus = EXPECTED_STATUS.get(path) ?? 200;
			const problems = [];
			if (record.httpStatus !== expectedStatus)
				problems.push(`http ${record.httpStatus} (expected ${expectedStatus})`);
			if (probe.scrollWidth > probe.clientWidth)
				problems.push(`overflow ${probe.scrollWidth} > ${probe.clientWidth}`);
			if (probe.visibleElements < 10) problems.push(`too few elements: ${probe.visibleElements}`);
			if (probe.textLength < 80) problems.push(`near-blank text: ${probe.textLength}`);
			if (probe.fatalMarker) problems.push(`fatal marker: ${probe.fatalMarker}`);
			record.ok = problems.length === 0;
			record.problems = problems;
		} catch (error) {
			// One retry on a transient navigation/probe error before the
			// record is judged.
			await page.close().catch(() => {});
			page = await context.newPage();
			try {
				await page.waitForTimeout(1500);
				const response = await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
				record.httpStatus = response ? response.status() : null;
				await page.waitForTimeout(100);
				const probe = await page.evaluate((markers) => {
					const doc = document.documentElement;
					const body = document.body;
					const visible = [...body.querySelectorAll('*')].filter((el) => {
						const r = el.getBoundingClientRect();
						const s = getComputedStyle(el);
						return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none';
					});
					const text = (body.innerText || '').trim();
					return {
						scrollWidth: doc.scrollWidth,
						clientWidth: doc.clientWidth,
						visibleElements: visible.length,
						textLength: text.length,
						fatalMarker:
							markers.find((m) =>
								m.startsWith('vite-')
									? !!document.querySelector(m)
									: (body.innerText || '').includes(m),
							) ?? null,
					};
				}, FATAL_MARKERS);
				Object.assign(record, probe);
				const expectedStatus = EXPECTED_STATUS.get(path) ?? 200;
				const problems = [];
				if (record.httpStatus !== expectedStatus)
					problems.push(`http ${record.httpStatus} (expected ${expectedStatus})`);
				if (probe.scrollWidth > probe.clientWidth)
					problems.push(`overflow ${probe.scrollWidth} > ${probe.clientWidth}`);
				if (probe.visibleElements < 10) problems.push(`too few elements: ${probe.visibleElements}`);
				if (probe.textLength < 80) problems.push(`near-blank text: ${probe.textLength}`);
				if (probe.fatalMarker) problems.push(`fatal marker: ${probe.fatalMarker}`);
				record.ok = problems.length === 0;
				record.problems = problems;
			} catch (retryError) {
				record.ok = false;
				record.problems = [
					`probe error: ${String(retryError.message || retryError).split('\n')[0]}`,
				];
			}
		}
		await page.close().catch(() => {});
		if (!record.ok) violations++;
		observations.push(record);
	}
	await context.close();
	process.stdout.write(`[final-crawl] ${combo.name}: ${URLs.length} url(s) done\n`);
}

await browser.close();

const out = resolve(REPO_ROOT, '.tmp/final-crawl-observations.json');
writeFileSync(out, `${JSON.stringify(observations, null, '\t')}\n`);
process.stdout.write(`[final-crawl] observations -> ${out}\n`);

const failed = observations.filter((r) => !r.ok);
for (const f of failed) {
	process.stdout.write(`[final-crawl] FAIL ${f.combo} ${f.path}: ${f.problems.join('; ')}\n`);
}
process.stdout.write(
	`[final-crawl] ${observations.length} probe(s) over ${URLs.length} url(s) x ${COMBOS.length} combo(s): ${failed.length} violation(s)\n`,
);
if (violations > 0) process.exit(1);
process.stdout.write('[final-crawl] all public pages pass\n');
