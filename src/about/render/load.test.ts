import { env } from 'cloudflare:test';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { PortfolioEnv } from '../../portfolio/data/contract.ts';
import { createD1PortfolioLoader } from '../../portfolio/load.ts';
import { ABOUT_DATA } from '../profile/data.ts';
import { SKILLS } from '../profile/skills.ts';
import { loadAbout } from './load.ts';

/**
 * About loader integration tests (Issue #102).
 *
 * Mirrors `src/portfolio/load.test.ts`: the workerd pool provides
 * a real D1 binding via `cloudflare:test#env`, and we exercise
 * `loadAbout` directly through the DI seam (`env` argument).
 * The repo-controlled copy is passed via the `data` override so
 * the test can drive a curated `experienceSlugs` list without
 * touching `ABOUT_DATA`.
 *
 * Coverage:
 *   1. Identity and external handles round-trip unchanged. Only skill names
 *      and ids reach the page.
 *   2. Experience subset resolves in narrative order — slugs that
 *      map to public+published rows come back, in the order they
 *      were listed.
 *   3. PUBLIC VISIBILITY BOUNDARY — slugs that resolve to
 *      draft / unlisted / archived rows are dropped, not surfaced
 *      as affordances.
 *   4. Unknown slugs are silently dropped.
 *   5. Empty / cleared `experienceSlugs` yields an empty `experience`
 *      list (no fabricated rows).
 *   6. Missing `DB` binding yields empty `experience` (no throw).
 */

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS portfolio_project (
    id TEXT PRIMARY KEY, slug TEXT NOT NULL UNIQUE, title TEXT NOT NULL,
    summary TEXT NOT NULL, role TEXT NOT NULL,
    period_start INTEGER NOT NULL, period_end INTEGER, period_label TEXT,
    motivation_md TEXT NOT NULL DEFAULT '', architecture_md TEXT, constraints_md TEXT,
    implementation_md TEXT, evidence_md TEXT, retrospective_md TEXT,
    facets TEXT NOT NULL DEFAULT '[]', technologies TEXT NOT NULL DEFAULT '[]',
    visibility TEXT NOT NULL DEFAULT 'public'
        CHECK (visibility IN ('public', 'unlisted', 'draft')),
    status TEXT NOT NULL DEFAULT 'published'
        CHECK (status IN ('published', 'archived')),
    pinned INTEGER NOT NULL DEFAULT 0, display_order INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS portfolio_link (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL REFERENCES portfolio_project(id) ON DELETE CASCADE,
    kind TEXT NOT NULL
        CHECK (kind IN ('repo', 'demo', 'release', 'article', 'shop', 'video', 'other')),
    label TEXT, url TEXT NOT NULL,
    display_order INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS portfolio_media (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL REFERENCES portfolio_project(id) ON DELETE CASCADE,
    r2_key TEXT NOT NULL, content_type TEXT NOT NULL,
    width INTEGER, height INTEGER,
    alt TEXT NOT NULL, caption TEXT,
    is_cover INTEGER NOT NULL DEFAULT 0, display_order INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
);
`;

async function applySchema(): Promise<void> {
	for (const stmt of SCHEMA_SQL.split(';')
		.map((s) => s.trim())
		.filter(Boolean)) {
		await env.DB.prepare(stmt).run();
	}
}

async function clearTables(): Promise<void> {
	for (const table of ['portfolio_link', 'portfolio_media', 'portfolio_project']) {
		await env.DB.prepare(`DELETE FROM ${table}`).run();
	}
}

async function seedOne(slug: string, overrides: Record<string, unknown> = {}): Promise<string> {
	const id = `t_${slug}`;
	const now = Date.now();
	const base = {
		slug,
		title: `Test ${slug}`,
		summary: 'summary',
		role: 'Solo developer',
		period_start: now,
		period_end: null,
		period_label: null,
		motivation_md: '',
		architecture_md: null,
		constraints_md: null,
		implementation_md: null,
		evidence_md: null,
		retrospective_md: null,
		facets: '["develop"]',
		technologies: '["TypeScript"]',
		visibility: 'public',
		status: 'published',
		pinned: 0,
		display_order: 100,
		created_at: now,
		updated_at: now,
	};
	const row = { ...base, ...overrides, id };
	await env.DB.prepare(
		`INSERT INTO portfolio_project (id, slug, title, summary, role, period_start, period_end, period_label, motivation_md, architecture_md, constraints_md, implementation_md, evidence_md, retrospective_md, facets, technologies, visibility, status, pinned, display_order, created_at, updated_at)
			 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18, ?19, ?20, ?21, ?22)`,
	)
		.bind(
			row.id,
			row.slug,
			row.title,
			row.summary,
			row.role,
			row.period_start,
			row.period_end,
			row.period_label,
			row.motivation_md,
			row.architecture_md,
			row.constraints_md,
			row.implementation_md,
			row.evidence_md,
			row.retrospective_md,
			row.facets,
			row.technologies,
			row.visibility,
			row.status,
			row.pinned,
			row.display_order,
			row.created_at,
			row.updated_at,
		)
		.run();
	return id;
}

/**
 * D1-only portfolio loader: the bundled CMS snapshot is a second,
 * publication-selected source, so loader tests that seed `portfolio_project`
 * rows isolate it by injecting `cmsProjects: []` (the workerd pool does not
 * apply `vi.mock` to the loader's own import of `notion/reader.ts`).
 */
const d1OnlyLoader = (envLike: object) =>
	createD1PortfolioLoader(envLike as PortfolioEnv, { cmsProjects: [] });

describe('about — repo-controlled data shape', () => {
	it('retains the public names without showing implementation decisions as a biography', () => {
		expect(ABOUT_DATA.identity.secondary).toMatch(/samuido.*361do.*rebuildup/);
		expect(JSON.stringify(ABOUT_DATA)).not.toMatch(
			/\/cv|parked。|foundation release|obligation|release gate/,
		);
	});
	it('has a populated identity cluster with all required fields', () => {
		expect(ABOUT_DATA.identity.name.length).toBeGreaterThan(0);
		expect(ABOUT_DATA.identity.handle.length).toBeGreaterThan(0);
		expect(ABOUT_DATA.identity.role.length).toBeGreaterThan(0);
		expect(ABOUT_DATA.identity.lead.length).toBeGreaterThan(0);
	});

	it('has at least one interest / current / future / handle entry', () => {
		expect(ABOUT_DATA.interests.length).toBeGreaterThan(0);
		expect(ABOUT_DATA.current.length).toBeGreaterThan(0);
		expect(ABOUT_DATA.future.active.length).toBeGreaterThan(0);
		expect(ABOUT_DATA.future.parked.length).toBeGreaterThan(0);
		expect(ABOUT_DATA.externalHandles.length).toBeGreaterThan(0);
	});

	it('every external handle has a non-empty label and absolute https href', () => {
		for (const handle of ABOUT_DATA.externalHandles) {
			expect(handle.label.length).toBeGreaterThan(0);
			expect(handle.href).toMatch(/^https:\/\//);
		}
	});

	it('every interest has a non-empty title and description', () => {
		for (const interest of ABOUT_DATA.interests) {
			expect(interest.title.length).toBeGreaterThan(0);
			expect(interest.description.length).toBeGreaterThan(0);
		}
	});

	it('every experience slug is well-formed (matches portfolio slug grammar)', () => {
		for (const slug of ABOUT_DATA.experienceSlugs) {
			expect(slug).toMatch(/^[a-z0-9][a-z0-9-]{0,127}$/);
		}
	});

	it('experience slug list contains no duplicates', () => {
		const slugs = ABOUT_DATA.experienceSlugs;
		expect(new Set(slugs).size).toBe(slugs.length);
	});
});

describe('about — loader DI seam (workerd pool, D1 binding)', () => {
	beforeEach(async () => {
		await applySchema();
		await clearTables();
	});
	afterEach(async () => {
		await clearTables();
	});

	it('keeps the other verified works and reports a failed lookup without leaking its body', async () => {
		await seedOne('ube-kosen-map');
		await seedOne('reel-2025');
		const db = {
			prepare: (sql: string) => ({
				bind: (value: string) => {
					if (value === 'ugoita') throw new Error('private-upstream-message');
					return env.DB.prepare(sql).bind(value);
				},
			}),
		} as unknown as D1Database;
		const aboutEnv = { DB: db };
		const data = await loadAbout(
			aboutEnv,
			{ ...ABOUT_DATA, experienceSlugs: ['ube-kosen-map', 'ugoita', 'unknown', 'reel-2025'] },
			d1OnlyLoader(aboutEnv),
		);
		expect(data.experience.map((p) => p.slug)).toEqual(['ube-kosen-map', 'reel-2025']);
		expect(data.experienceUnavailable).toBe(true);
		expect(JSON.stringify(data)).not.toContain('private-upstream-message');
	});
	it('returns empty experience when DB is missing', async () => {
		const data = await loadAbout(
			{},
			{
				...ABOUT_DATA,
				experienceSlugs: ['ube-kosen-map', 'reel-2025'],
			},
			d1OnlyLoader({}),
		);
		expect(data.experience).toEqual([]);
		// Repo-controlled fields are still returned.
		expect(data.identity).toEqual(ABOUT_DATA.identity);
		expect(data.externalHandles).toEqual(ABOUT_DATA.externalHandles);
		expect(data.skills).toEqual(SKILLS.map(({ id, name }) => ({ id, name })));
		expect(JSON.stringify(data)).not.toContain('/portfolio/multislicer');
		expect(data).not.toHaveProperty('career');
	});

	it('keeps the profile when the publication cannot be read', async () => {
		const result = await loadAbout({
			DB: {
				prepare() {
					throw new Error('unavailable');
				},
			},
		} as unknown as PortfolioEnv);
		expect(result.experience).toEqual([]);
		expect(result.experienceUnavailable).toBe(true);
		expect(result.identity).toEqual(ABOUT_DATA.identity);
	});

	it('resolves experience slugs in narrative order (NOT canonical sort)', async () => {
		await seedOne('ube-kosen-map', { title: 'First', display_order: 999 });
		await seedOne('reel-2025', { title: 'Second', display_order: 1 });
		await seedOne('ugoita', { title: 'Third', display_order: 500 });

		// Narrative order: third → first → second. The loader must
		// NOT re-sort by display_order; the order is determined by
		// the slug list passed in.
		const data = await loadAbout(
			env,
			{
				...ABOUT_DATA,
				experienceSlugs: ['ugoita', 'ube-kosen-map', 'reel-2025'],
			},
			d1OnlyLoader(env),
		);
		expect(data.experienceUnavailable).toBe(false);
		expect(data.experience.map((p) => p.slug)).toEqual(['ugoita', 'ube-kosen-map', 'reel-2025']);
	});

	it('PUBLIC BOUNDARY — drops draft rows', async () => {
		await seedOne('ube-kosen-map', { visibility: 'draft' });
		const data = await loadAbout(
			env,
			{
				...ABOUT_DATA,
				experienceSlugs: ['ube-kosen-map'],
			},
			d1OnlyLoader(env),
		);
		expect(data.experience).toEqual([]);
	});

	it('PUBLIC BOUNDARY — drops unlisted rows', async () => {
		await seedOne('ube-kosen-map', { visibility: 'unlisted' });
		const data = await loadAbout(
			env,
			{
				...ABOUT_DATA,
				experienceSlugs: ['ube-kosen-map'],
			},
			d1OnlyLoader(env),
		);
		expect(data.experience).toEqual([]);
	});

	it('PUBLIC BOUNDARY — drops archived rows', async () => {
		await seedOne('ube-kosen-map', { status: 'archived' });
		const data = await loadAbout(
			env,
			{
				...ABOUT_DATA,
				experienceSlugs: ['ube-kosen-map'],
			},
			d1OnlyLoader(env),
		);
		expect(data.experience).toEqual([]);
	});

	it('silently drops unknown slugs', async () => {
		await seedOne('ube-kosen-map');
		await seedOne('withheld-public');
		const data = await loadAbout(
			env,
			{
				...ABOUT_DATA,
				experienceSlugs: ['ube-kosen-map', 'ugoita', 'withheld-public'],
			},
			d1OnlyLoader(env),
		);
		expect(data.experience).toHaveLength(1);
		expect(data.experience[0]?.slug).toBe('ube-kosen-map');
	});

	it('falls back to ABOUT_DATA when no override is passed', async () => {
		await seedOne('ube-kosen-map');
		await seedOne('ugoita');
		await seedOne('reel-2025');
		const data = await loadAbout(env, undefined, d1OnlyLoader(env));
		expect(data.experience.map((p) => p.slug)).toEqual(['ube-kosen-map', 'reel-2025']);
	});

	it('empty experienceSlugs yields empty experience (no fabrication)', async () => {
		await seedOne('not-curated');
		const data = await loadAbout(
			env,
			{
				...ABOUT_DATA,
				experienceSlugs: [],
			},
			d1OnlyLoader(env),
		);
		expect(data.experience).toEqual([]);
	});
});
