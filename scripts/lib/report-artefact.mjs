#!/usr/bin/env node
/**
 * One "report page → committed artefact" capture (Issue #1621).
 *
 * The operator reports (`scripts/reports/**`, `scripts/make-*`,
 * `scripts/markdown/format-report.mjs`) build an HTML page from a
 * measurement and then turn that page into the image the verification
 * document shows. That last step is one contract:
 *
 *   1. the artefact is WebP (PNG only where the issue named a PNG);
 *   2. Chromium renders it at a fixed viewport and device scale, so the
 *      committed bytes are reproducible;
 *   3. Playwright cannot emit WebP, so the screenshot stays in memory and
 *      `sharp` re-encodes it — no intermediate PNG reaches disk;
 *   4. the width cap and quality belong to the caller, because each page
 *      is laid out differently.
 *
 * Those four facts had been copied into six scripts, so a new report could
 * change the encoding, or leave a PNG behind, by copying an older sibling.
 * This module owns only the pipeline: the report's HTML, its viewport and
 * what the page claims stay with the report.
 */

import { mkdirSync } from 'node:fs';
import { dirname, extname } from 'node:path';
import { pathToFileURL } from 'node:url';

/** A committed report artefact is capped at this width. */
const ARTEFACT_WIDTH = 1600;
/** …and encoded at this WebP quality. */
const ARTEFACT_QUALITY = 80;

/**
 * Reject an artefact target whose extension the report may not write.
 *
 * `allowPng` exists only for the reports whose issue named a PNG; every
 * other report commits WebP (a committed PNG is several times larger for
 * no evidentiary gain).
 *
 * @param {string} target artefact path
 * @param {{ allowPng?: boolean }} [options]
 * @returns {string} the target's extension, lower-cased
 */
export function assertArtefactTarget(target, { allowPng = false } = {}) {
	const extension = extname(target).toLowerCase();
	if (extension === '.webp') return extension;
	if (allowPng && extension === '.png') return extension;
	throw new Error(
		allowPng
			? `verification artefact must be .webp or .png: ${target}`
			: `refusing to write a non-WebP verification artefact: ${target}`,
	);
}

/**
 * Render a local report page and write the committed artefact image.
 *
 * The page is loaded from `file://` with `waitUntil: 'load'`: a report is a
 * static document, so there is no network state to wait for. The browser is
 * always closed, including when the encode fails.
 *
 * @param {string} htmlPath report page written to `.tmp/`
 * @param {string} target artefact path (`.webp`, or `.png` when allowed)
 * @param {{
 *   viewportWidth?: number,
 *   viewportHeight?: number,
 *   width?: number,
 *   quality?: number,
 *   allowPng?: boolean,
 *   scale?: number,
 * }} [options]
 * @returns {Promise<{ width: number, height: number, size: number }>}
 */
export async function shootReportPage(htmlPath, target, options = {}) {
	const {
		viewportWidth = 1280,
		viewportHeight = 1400,
		width = ARTEFACT_WIDTH,
		quality = ARTEFACT_QUALITY,
		allowPng = false,
		scale = 1,
	} = options;
	const extension = assertArtefactTarget(target, { allowPng });
	const { chromium } = await import('@playwright/test');
	const { default: sharp } = await import('sharp');
	mkdirSync(dirname(target), { recursive: true });
	const browser = await chromium.launch();
	const page = await browser.newPage({
		viewport: { width: viewportWidth, height: viewportHeight },
		deviceScaleFactor: scale,
	});
	try {
		await page.goto(pathToFileURL(htmlPath).href, { waitUntil: 'load' });
		const capture = await page.screenshot({ fullPage: true });
		const image = sharp(capture).resize({ width, withoutEnlargement: true });
		return extension === '.png'
			? await image.png({ compressionLevel: 9 }).toFile(target)
			: await image.webp({ quality }).toFile(target);
	} finally {
		await browser.close();
	}
}
