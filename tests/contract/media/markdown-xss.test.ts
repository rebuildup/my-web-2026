/// <reference path="../../../node_modules/@cloudflare/vitest-plugin/types/cloudflare-test.d.ts" />
import { SELF, applyD1Migrations, env } from 'cloudflare:test';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
	MARKDOWN_XSS_FIXTURE_SLUG,
	markdownXssFixtureRowValues,
} from '../../fixtures/markdown/xss.ts';
import { applyPublicationSchema } from '../fixtures/portfolio-d1.ts';

/**
 * Worker-level boundary for the article corpus (Issue #451, re-scoped
 * by Issue #1781).
 *
 * This suite used to seed the XSS corpus as a published
 * `portfolio_project` row and fetch `GET /portfolio/<slug>` to prove
 * the renderer escapes it through real SSR. Two architecture facts
 * make that fixture unreachable now:
 *
 *   1. The release publication selection
 *      (`src/i18n/router/publication.json`) serves only its `projects`
 *      slugs; every other slug — including this fixture — answers 404
 *      before the loader runs.
 *   2. Every selected work is a v2 CMS record whose ordered `body`
 *      wins the authoring merge (`mergeCmsAuthoring`), so a D1-side
 *      section body cannot reach the renderer on a published route
 *      either.
 *
 * The strongest boundary the Worker can now offer is asserted here:
 * the corpus row exists in D1 and the route still refuses to render
 * it. Renderer-level escaping stays covered by
 * `src/portfolio/markdown/security.test.tsx` and
 * `src/portfolio/markdown/notion.test.tsx`, which exercise the same
 * `executableMarkupFindings` oracle without needing a published slug.
 */

/**
 * The portfolio migration, inlined — schema-equivalent to
 * `migrations/0007_portfolio.sql` (same rule as before: workerd cannot
 * `fs.readFile`, and structural drift here is a test bug, not style).
 */
const MIGRATIONS = [
	{
		name: '0007_portfolio',
		queries: [
			`CREATE TABLE IF NOT EXISTS portfolio_project (
    id                  TEXT    PRIMARY KEY,
    slug                TEXT    NOT NULL UNIQUE,
    title               TEXT    NOT NULL,
    summary             TEXT    NOT NULL,
    role                TEXT    NOT NULL,
    period_start        INTEGER NOT NULL,
    period_end          INTEGER,
    period_label        TEXT,
    motivation_md       TEXT    NOT NULL DEFAULT '',
    architecture_md     TEXT,
    constraints_md      TEXT,
    implementation_md   TEXT,
    evidence_md         TEXT,
    retrospective_md    TEXT,
    facets              TEXT    NOT NULL DEFAULT '[]',
    technologies        TEXT    NOT NULL DEFAULT '[]',
    visibility          TEXT    NOT NULL DEFAULT 'public'
        CHECK (visibility IN ('public', 'unlisted', 'draft')),
    status              TEXT    NOT NULL DEFAULT 'published'
        CHECK (status IN ('published', 'archived')),
    pinned              INTEGER NOT NULL DEFAULT 0,
    display_order       INTEGER NOT NULL DEFAULT 0,
    created_at          INTEGER NOT NULL,
    updated_at          INTEGER NOT NULL
);`,
			`CREATE INDEX IF NOT EXISTS idx_portfolio_project_status
    ON portfolio_project(status, visibility, display_order, updated_at);`,
			`CREATE INDEX IF NOT EXISTS idx_portfolio_project_slug
    ON portfolio_project(slug);`,
			`CREATE INDEX IF NOT EXISTS idx_portfolio_project_pinned
    ON portfolio_project(pinned);`,
			`CREATE TABLE IF NOT EXISTS portfolio_link (
    id              TEXT    PRIMARY KEY,
    project_id      TEXT    NOT NULL REFERENCES portfolio_project(id) ON DELETE CASCADE,
    kind            TEXT    NOT NULL
        CHECK (kind IN ('repo', 'demo', 'release', 'article', 'shop', 'video', 'other')),
    label           TEXT,
    url             TEXT    NOT NULL,
    display_order   INTEGER NOT NULL DEFAULT 0,
    created_at      INTEGER NOT NULL
);`,
			`CREATE INDEX IF NOT EXISTS idx_portfolio_link_project
    ON portfolio_link(project_id, display_order);`,
			`CREATE TABLE IF NOT EXISTS portfolio_media (
    id              TEXT    PRIMARY KEY,
    project_id      TEXT    NOT NULL REFERENCES portfolio_project(id) ON DELETE CASCADE,
    r2_key          TEXT    NOT NULL,
    content_type    TEXT    NOT NULL,
    width           INTEGER,
    height          INTEGER,
    alt             TEXT    NOT NULL,
    caption         TEXT,
    is_cover        INTEGER NOT NULL DEFAULT 0,
    display_order   INTEGER NOT NULL DEFAULT 0,
    created_at      INTEGER NOT NULL
);`,
			`CREATE INDEX IF NOT EXISTS idx_portfolio_media_project
    ON portfolio_media(project_id, display_order);`,
			`CREATE UNIQUE INDEX IF NOT EXISTS idx_portfolio_media_one_cover
    ON portfolio_media(project_id) WHERE is_cover = 1;`,
		],
	},
];

const FIXTURE_SLUG = MARKDOWN_XSS_FIXTURE_SLUG;
const D1 = () => env.DB;

beforeAll(async () => {
	await applyD1Migrations(D1(), MIGRATIONS);
	await applyPublicationSchema(env.DB);
	const values = markdownXssFixtureRowValues();
	await D1()
		.prepare(
			`INSERT OR REPLACE INTO portfolio_project (
			id, slug, title, summary, role, period_start, period_end, period_label,
			motivation_md, facets, technologies, visibility, status, pinned,
			display_order, created_at, updated_at
		) VALUES (${values.map((_, index) => `?${index + 1}`).join(', ')})`,
		)
		.bind(...values)
		.run();
});

afterAll(async () => {
	await D1().prepare('DELETE FROM portfolio_project WHERE slug = ?1').bind(FIXTURE_SLUG).run();
});

describe('Worker SSR: unpublished article corpus is refused (Issue #451 / #1781)', () => {
	it('answers 404 for the fixture slug even though a published D1 row exists', async () => {
		const res = await SELF.fetch(`https://example.com/portfolio/${FIXTURE_SLUG}`);
		expect(res.status).toBe(404);
		const html = await res.text();
		// The corpus never reaches a document: no article region, no
		// payload text, no executable markup anywhere in the response.
		expect(html).not.toContain('portfolio-detail');
		expect(html).not.toContain('__xssFired');
	});

	it('does not leak the fixture row into the public list', async () => {
		const res = await SELF.fetch('https://example.com/portfolio');
		expect(res.status).toBe(200);
		const html = await res.text();
		expect(html).not.toContain(FIXTURE_SLUG);
	});
});
