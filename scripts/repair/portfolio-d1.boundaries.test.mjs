import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

/**
 * Boundary coverage: the D1 repair tool and the regular ingest paths
 * must not depend on each other (Issue #1610 re-audit, comment
 * 7978592552 — "正規ingestとの切り分け").
 *
 * Why this matters
 * ----------------
 * The repair tool is a conditional, explicitly-gated UPDATE generator
 * over an already-ingested store. The regular ingest paths
 * (`scripts/publish/portfolio-production.mjs` — production
 * prepare/publish UPSERT; `scripts/seed/portfolio.mjs` — local seed;
 * `scripts/sync/portfolio-notion.mjs` — Notion → committed snapshot)
 * are the ONLY way rows are created or content is brought in. If the
 * repair tool ever grew an import into those paths it would silently
 * acquire their write surfaces; if an ingest path imported the repair
 * tool, a routine publish would start "repairing" as a side effect.
 * Either direction would erase the audit boundary between "ingest the
 * reviewed content" and "repair storage drift against it".
 *
 * These tests grep the ACTUAL import statements, so a new import is
 * caught without running any D1 code.
 */

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../..');

const REPAIR_PATH = 'scripts/repair/portfolio-d1.mjs';

/** The regular ingest / publication paths for portfolio D1 data. */
const INGEST_PATHS = [
	'scripts/publish/portfolio-production.mjs',
	'scripts/seed/portfolio.mjs',
	'scripts/sync/portfolio-notion.mjs',
];

/** Import statements of an ESM source (static and dynamic). */
function importPaths(source) {
	const paths = [];
	const staticRe = /\bimport\s+(?:[\s\S]*?from\s+)?['"]([^'"]+)['"]/g;
	const dynamicRe = /\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g;
	for (const re of [staticRe, dynamicRe]) {
		for (const match of source.matchAll(re)) paths.push(match[1]);
	}
	return paths;
}

/**
 * Strip line/block comments so a test can assert on CODE references
 * without tripping over the header doc, which legitimately NAMES the
 * ingest paths it must stay separated from.
 */
function withoutComments(source) {
	return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1');
}

describe('repair tool / regular ingest separation (Issue #1610 re-audit)', () => {
	const repairSource = readFileSync(resolve(root, REPAIR_PATH), 'utf8');

	it('the repair tool imports ONLY the D1 driver, CLI parser, node builtins and the kind-label leaf', () => {
		const imports = importPaths(repairSource).filter((p) => !p.startsWith('node:'));
		assert.deepEqual(imports, [
			'../d1/driver.mjs',
			'../lib/cli.mjs',
			'../../src/portfolio/data/kind-labels.ts',
		]);
	});

	it('the repair tool never imports or invokes an ingest / publish / sync / migrate path', () => {
		for (const path of importPaths(repairSource)) {
			assert.ok(
				!/(^|\/)(sync|publish|migrate|seed|ingest)(\/|\.|$)/.test(path.replace('node:', '')),
				`repair tool must not import ingest-path module: ${path}`,
			);
		}
		// code references (comments excluded — the header doc names the
		// ingest paths it must stay separated from)
		const code = withoutComments(repairSource);
		assert.ok(!code.includes('portfolio-production'), 'no code reference to the publish driver');
		assert.ok(!code.includes('seed/portfolio'), 'no code reference to the seed path');
	});

	for (const ingestPath of INGEST_PATHS) {
		it(`ingest path ${ingestPath} never imports or invokes the repair tool`, () => {
			const source = readFileSync(resolve(root, ingestPath), 'utf8');
			assert.ok(
				!source.includes('repair/portfolio-d1'),
				`${ingestPath} must not reference the repair tool`,
			);
			for (const path of importPaths(source)) {
				assert.ok(
					!path.includes('repair/'),
					`${ingestPath} must not import from scripts/repair/: ${path}`,
				);
			}
		});
	}

	it('the repair tool documents that missing rows go through the regular ingest path', () => {
		// The cover-row-missing fail-closed path must point at the ingest
		// path, never at an INSERT inside this tool.
		assert.ok(repairSource.includes('never INSERTs'));
		assert.ok(repairSource.includes('ingest the row first'));
	});
});
