#!/usr/bin/env node
/**
 * The shared verification-capture contract.
 *
 * Why this module exists
 * ----------------------
 * A capture renders a shipped Storybook story through a generated Vite
 * harness on loopback (Chromium refuses ES modules from `file://`) and then
 * writes a WebP artefact under a width cap, a quality setting and a byte
 * budget. Those facts had been copied into fifteen scripts, so a new capture
 * could change the budget — or skip the loopback confinement — by copying an
 * older sibling instead of importing the contract.
 *
 * This module owns only the capture-shaped constants and the two pure guards.
 * It sits beside `scripts/lib/runtime/server.mjs`, which owns "start a local
 * server for a measurement"; a capture keeps its story id, its harness markup
 * and its judgement, which are what make it specific.
 */

import { dirname, extname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../../');

/** Committed captures are WebP: width cap, quality, and a size budget. */
export const SCREENSHOT_MAX_WIDTH = 1600;
export const SCREENSHOT_QUALITY = 80;
export const SCREENSHOT_BUDGET_BYTES = 300 * 1024;

/** Whether a capture fits the verification-artefact budget (pure). */
export function screenshotBudgetVerdict(bytes) {
	return {
		bytes,
		kb: Math.round(bytes / 1024),
		withinBudget: bytes <= SCREENSHOT_BUDGET_BYTES,
	};
}

/**
 * Reject an output path that is not WebP, or that leaves the repository
 * (pure).
 */
export function assertWebpOutputPath(path, repoRoot = REPO_ROOT) {
	if (extname(path).toLowerCase() !== '.webp') {
		throw new Error(`refusing to write a non-WebP verification artefact: ${path}`);
	}
	const rel = relative(repoRoot, resolve(repoRoot, path));
	if (rel.startsWith('..')) {
		throw new Error(`refusing to write outside the repository: ${path}`);
	}
	return rel;
}
