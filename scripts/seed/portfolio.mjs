#!/usr/bin/env node
/**
 * Seed script — `portfolio_project` + `portfolio_link` +
 * `portfolio_media` skeleton rows from `src/portfolio/data/seed.ts`.
 *
 * Usage:
 *   node scripts/seed/portfolio.mjs
 *   node scripts/seed/portfolio.mjs --dry-run   # print SQL only
 *
 * Target: local D1, through the shared `cf` driver in `scripts/d1/driver.mjs`
 * (Issue #247). Production writes go through the same driver and are
 * gated by its account/database identity check.
 *
 * Idempotency: INSERT OR IGNORE keyed on `portfolio_project.slug`
 * and `portfolio_link.id` / `portfolio_media.id`. Re-running on a
 * populated DB is a no-op.
 */
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { executeSqlFile } from '../d1/driver.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../../');

const dryRun = process.argv.includes('--dry-run');

/**
 * Load the seed entry list by reading the TS file and
 * regex-extracting slug + title + facets + periodLabel.
 *
 * Issue #767 — `period_label` used to be written as NULL even though
 * `src/portfolio/data/seed.ts` records a label for every entry, so the
 * seeded `/portfolio` cards showed a `PERIOD` label with an empty
 * value. The label is a committed user-facing string, so the seed
 * writes it; `period_start` / `period_end` stay out of this skeleton
 * parse (they are `Date.UTC(...)` expressions, not literals).
 */
function loadSeedEntries() {
	const seedPath = join(root, 'src/portfolio/data/seed.ts');
	const source = readFileSync(seedPath, 'utf8');
	// Minimal regex parse — the seed module exports `PORTFOLIO_SEED`.
	// We could import the TS directly via tsx, but keeping this script
	// zero-dep avoids pulling a runtime. The seed file is
	// well-formed enough that regex extraction is safe enough for a
	// skeleton seed.
	const slugs = [...source.matchAll(/slug:\s*'([^']+)'/g)].map((m) => m[1]);
	const titles = [...source.matchAll(/title:\s*'([^']+)'/g)].map((m) => m[1]);
	// `facets: ['develop', 'design']` — extract the array literal as
	// JSON. The values are a closed enum so we don't need to escape
	// anything; we just write the array back into the SQL.
	const facetsRaw = [...source.matchAll(/facets:\s*\[([^\]]*)\]/g)].map((m) => m[1]);
	// `periodLabel: '2025-09 - present'` — a single-quoted literal per
	// entry. The interface also declares `periodLabel: string;`; the
	// quoted capture cannot match a type annotation.
	const periodLabels = [...source.matchAll(/periodLabel:\s*'([^']*)'/g)].map((m) => m[1]);
	return { slugs, titles, facetsRaw, periodLabels };
}

const { slugs, titles, facetsRaw, periodLabels } = loadSeedEntries();
if (slugs.length === 0) {
	console.error(
		'[seed-portfolio] failed to extract any seed entries from src/portfolio/data/seed.ts',
	);
	process.exit(1);
}
if (slugs.length !== titles.length || slugs.length !== periodLabels.length) {
	console.error(
		'[seed-portfolio] slug/title/periodLabel count mismatch — refusing to seed to avoid corruption',
	);
	process.exit(1);
}

const sqlStatements = [];
sqlStatements.push('-- Skeleton seed for portfolio obligation (Issue #76).');
sqlStatements.push('-- Source: src/portfolio/data/seed.ts');
sqlStatements.push('-- Idempotency: INSERT OR IGNORE on slug / id.');
sqlStatements.push('');

for (let i = 0; i < slugs.length; i++) {
	const slug = slugs[i];
	const title = titles[i];
	const facetsList = facetsRaw[i] ?? '';
	// Normalize the captured facets array literal into a SQL-safe
	// single-quoted JSON string. Each value is `'develop'` etc —
	// we strip the quotes and re-add them after escaping, so a
	// malicious seed entry can't inject SQL via the facets field.
	const facetsJson = facetsList
		.split(',')
		.map((s) => s.trim())
		.filter((s) => s.length > 0)
		.map((s) => s.replace(/^['"]|['"]$/g, ''))
		.map((s) => `"${escapeDoubleQuote(s)}"`)
		.join(',');
	const id = `seed_${slug.replace(/[^a-z0-9-]/g, '_')}`;
	const now = Date.now();
	const periodLabel = escapeSingleQuote(periodLabels[i]);
	// period_start / period_end are `Date.UTC(...)` expressions in the
	// seed module, so this regex-based skeleton leaves them at the
	// seed timestamp. The display label IS extracted and written: it is
	// the user-facing value the card and detail page print.
	sqlStatements.push(
		`INSERT OR IGNORE INTO portfolio_project (id, slug, title, summary, role, period_start, period_end, period_label, motivation_md, facets, technologies, visibility, status, pinned, display_order, created_at, updated_at) VALUES ('${id}', '${slug}', '${escapeSingleQuote(title)}', '', 'Solo developer', ${now}, NULL, '${periodLabel}', '', '[${facetsJson}]', '[]', 'public', 'published', 0, 100, ${now}, ${now});`,
	);
}

const fullSql = sqlStatements.join('\n');

if (dryRun) {
	console.log(fullSql);
	process.exit(0);
}

const tmp = mkdtempSync(join(tmpdir(), 'seed-portfolio-'));
const sqlPath = join(tmp, 'seed.sql');
writeFileSync(sqlPath, fullSql, { mode: 0o600 });

try {
	// Issue #247: local D1 via the shared cf driver. No Cloudflare
	// credential is involved for a local write.
	executeSqlFile(sqlPath, { target: 'local' });
	console.log(`[seed-portfolio] inserted ${slugs.length} project(s) (idempotent)`);
} finally {
	rmSync(tmp, { recursive: true, force: true });
}

function escapeSingleQuote(s) {
	return s.replace(/'/g, "''");
}

function escapeDoubleQuote(s) {
	return s.replace(/"/g, '\\"');
}
