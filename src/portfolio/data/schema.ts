import { z } from 'zod';
import {
	type SlugGrammar,
	classifySlugCandidate,
	describeSlugRejection,
} from '../../i18n/text/slug-identity.ts'; // `.ts` on purpose: `scripts/check-i18n/policy.mjs` imports this module directly, and Node's ESM resolver does not add extensions

/**
 * Portfolio schema — TypeScript types + Zod validators.
 *
 * Source of truth for the on-the-wire shape of portfolio
 * project entries. The D1 migration (`migrations/0007_portfolio.sql`)
 * owns the on-disk shape; this module owns the in-process shape
 * that the loader returns and the UI consumes.
 *
 * Cross-references:
 *   * `migrations/0007_portfolio.sql` — D1 schema
 *   * `docs/personal/domain.md` §11 narrative invariants
 *   * `docs/personal/knowledge-model.md` — Temporal State semantics
 *   * ADR-0008 obligation-oriented — `portfolio` is its own obligation
 *
 * Import specifiers: the `../i18n/**` imports below carry the `.ts`
 * extension on purpose. `scripts/check-i18n/policy.mjs` and
 * (formerly also `scripts/capture-i18n/unicode-slug.mjs`, removed in
 * Issue #1621) load THIS module directly so the CI evidence is produced
 * by the code the Worker ships; Node's
 * type-stripping loader resolves ESM specifiers literally and raises
 * `ERR_MODULE_NOT_FOUND` for an extensionless specifier, so
 * `tsconfig.json#allowImportingTsExtensions` is what lets TypeScript
 * accept them. Local imports in this file stay extensionless, as
 * everywhere else in `src/`.
 *
 * Notes on choices:
 *   * `facets` is a closed enum today (`develop` | `video` |
 *     `design` | `other`). It is persisted as a JSON-encoded TEXT
 *     column because the foundation intentionally does not
 *     promote facets to a separate N:M table — the vocabulary is
 *     small and `docs/domain/surface/capabilities.md` treats
 *     `work-dev` / `work-video` / `work-design` as facet
 *     candidates, not independent capabilities.
 *   * `technologies` is `string[]`, also JSON-encoded TEXT. Free-form.
 *   * Markdown fields are stored as plain TEXT — the loader does
 *     not render them. UI (#77) owns rendering.
 */

export const PORTFOLIO_FACETS = ['develop', 'video', 'design', 'other'] as const;
export type PortfolioFacet = (typeof PORTFOLIO_FACETS)[number];

export const PORTFOLIO_VISIBILITIES = ['public', 'unlisted', 'draft'] as const;
export type PortfolioVisibility = (typeof PORTFOLIO_VISIBILITIES)[number];

export const PORTFOLIO_STATUSES = ['published', 'archived'] as const;
export type PortfolioStatus = (typeof PORTFOLIO_STATUSES)[number];

/**
 * What this repository KNOWS about a project's rights (ADR-0019 §2.2).
 *
 * `reviewed` means the rights evidence is in the repository and the
 * gate confirmed it. `unreviewed` means it is not — the legacy corpus
 * (Issue #811) has no rights record at all, and the public surface says
 * so instead of implying clearance. It is an INPUT, not a verdict: the
 * owner decides what is published.
 */
export const PORTFOLIO_EVIDENCE_STATUSES = ['reviewed', 'unreviewed'] as const;
export type PortfolioEvidenceStatus = (typeof PORTFOLIO_EVIDENCE_STATUSES)[number];

export const PORTFOLIO_LINK_KINDS = [
	'repo',
	'demo',
	'release',
	'article',
	'shop',
	'video',
	'other',
] as const;
export type PortfolioLinkKind = (typeof PORTFOLIO_LINK_KINDS)[number];

/**
 * Slug grammar: `[a-z0-9][a-z0-9-]{0,127}`. Same family as the
 * reactions slug, slightly relaxed to allow hyphens (project
 * names use them — e.g. `aulymo`, `multi-slicer`, `tastile`).
 */
export const SLUG_REGEX = /^[a-z0-9][a-z0-9-]{0,127}$/;

/** Maximum slug length, shared by the pattern and the grammar descriptor. */
export const MAX_SLUG_LEN = 128;

/**
 * The portfolio slug grammar as one value (Issue #433).
 *
 * `portfolio/` owns the grammar; `src/i18n/text/slug-identity.ts` owns the
 * rule for applying it — which is why a non-ASCII candidate is refused
 * as a policy decision with a reason, instead of silently failing a
 * pattern test that a reader cannot interpret.
 */
export const PORTFOLIO_SLUG_GRAMMAR: SlugGrammar = {
	name: 'portfolio-slug',
	pattern: SLUG_REGEX,
	maxLength: MAX_SLUG_LEN,
};

/**
 * The single validation seam for a portfolio slug.
 *
 * The accept set is unchanged, so route parsing, admin writes and the
 * existing tests keep their contract. Two message details do change:
 *
 *   - the ASCII / grammar rejection is now rendered from the owner's
 *     own pattern (`describeSlugRejection`), which has no `/…/`
 *     delimiters, so `slug must match ^[a-z0-9][a-z0-9-]{0,127}$`
 *     replaces the older hand-written literal; and
 *   - the Zod issue `code` is `custom` (a `superRefine` refusal) rather
 *     than `invalid_format` (a `regex` failure).
 *
 * Both are reason-compatible, not byte-identical, and no shipped
 * consumer reads either (`src/portfolio/public.ts` and
 * `src/routes/portfolio/$slug.tsx` branch on `success`).
 *
 * What is new is the non-ASCII refusal: a slug candidate such as
 * `café` (NFC) or `café` (NFD) now fails with the code point that was
 * found instead of an unexplained pattern mismatch — and, crucially,
 * it is NOT folded into `/cafe`, which would silently merge two
 * different projects.
 */
export const SlugSchema = z.string().superRefine((value, ctx) => {
	const verdict = classifySlugCandidate(value, PORTFOLIO_SLUG_GRAMMAR);
	if (verdict.ok) return;
	ctx.addIssue({
		code: 'custom',
		message: `slug ${describeSlugRejection(verdict, PORTFOLIO_SLUG_GRAMMAR)}`,
	});
});
export const FacetSchema = z.enum(PORTFOLIO_FACETS);
export const VisibilitySchema = z.enum(PORTFOLIO_VISIBILITIES);
export const StatusSchema = z.enum(PORTFOLIO_STATUSES);
export const EvidenceStatusSchema = z.enum(PORTFOLIO_EVIDENCE_STATUSES);
export const LinkKindSchema = z.enum(PORTFOLIO_LINK_KINDS);

/**
 * Raw row shape as D1 returns it. Snake_case to match the SQL
 * columns; the loader converts to the camelCase `Portfolio*`
 * interfaces below.
 */
export interface PortfolioProjectRow {
	id: string;
	slug: string;
	title: string;
	summary: string;
	/**
	 * The recorded role of the person behind the project — `null`
	 * when no role is recorded.
	 *
	 * The column still carries two claims (a person's role and a kind
	 * of work derived from the facets). Issue #813 decides that only
	 * the first one may be published, and that the absence of a role
	 * is a state the type has to be able to express.
	 *
	 * The D1 column stays `NOT NULL`: "no role is recorded" is the
	 * EMPTY STRING there, and `rowToProject` maps it to `null`. The
	 * alternative — making the column nullable — needs a table rebuild,
	 * and SQLite rewrites the child tables' foreign keys when a table is
	 * renamed (measured; see `migrations/0010_portfolio_evidence_status.sql`).
	 */
	role: string | null;
	period_start: number;
	period_end: number | null;
	period_label: string | null;
	motivation_md: string;
	architecture_md: string | null;
	constraints_md: string | null;
	implementation_md: string | null;
	evidence_md: string | null;
	retrospective_md: string | null;
	facets: string; // JSON array
	technologies: string; // JSON array
	visibility: string;
	status: string;
	pinned: number; // 0/1
	display_order: number;
	created_at: number;
	updated_at: number;
	/**
	 * What this repository knows about the project's rights.
	 *
	 * `unreviewed` for the legacy corpus (Issue #811): the rights record
	 * does not exist, and the public surface renders that fact.
	 */
	evidence_status: string;
}

export interface PortfolioLinkRow {
	id: string;
	project_id: string;
	kind: string;
	label: string | null;
	url: string;
	display_order: number;
	created_at: number;
}

export interface PortfolioMediaRow {
	id: string;
	project_id: string;
	r2_key: string;
	content_type: string;
	width: number | null;
	height: number | null;
	alt: string;
	caption: string | null;
	is_cover: number; // 0/1
	display_order: number;
	created_at: number;
}

/** Public (camelCase) shape returned to the UI / consumers. */
export interface PortfolioLink {
	id: string;
	kind: PortfolioLinkKind;
	label: string | null;
	url: string;
	displayOrder: number;
}

export interface PortfolioMedia {
	id: string;
	r2Key: string;
	contentType: string;
	width: number | null;
	height: number | null;
	alt: string;
	caption: string | null;
	isCover: boolean;
	displayOrder: number;
	/** Composed absolute URL for `<img src>` / OGP. Null when env.MEDIA is unbound. */
	url: string | null;
}

/**
 * One block of the v2 ordered body (Issue #1473). The discriminant
 * is `type`; every variant carries exactly the fields its renderer
 * needs — no Notion payload shape survives into this contract.
 *
 *   - `heading` — an authored heading at Notion level 1–3. The text
 *     is plain (rich text already resolved at ingest).
 *   - `paragraph` / `quote` — render-ready Markdown source.
 *   - `list` — consecutive same-style items grouped at ingest; items
 *     are render-ready Markdown source lines.
 *   - `code` — fenced-code content with its Notion language tag.
 *   - `divider` — a horizontal rule.
 *   - `media` — `r2Key` of a `project.media[]` entry; the position in
 *     the body IS the author's placement (no separate gallery order).
 *   - `video` — an external video URL (YouTube embeds render through
 *     the facade; anything else renders as a link).
 *   - `link` — a standalone bookmark, rendered as a link row.
 */
export type PortfolioBodyBlock =
	| { type: 'heading'; level: 1 | 2 | 3; text: string }
	| { type: 'paragraph'; markdown: string }
	| { type: 'quote'; markdown: string }
	| { type: 'list'; ordered: boolean; items: readonly string[] }
	| { type: 'code'; language: string; code: string }
	| { type: 'divider' }
	| { type: 'media'; r2Key: string }
	| { type: 'video'; url: string; label: string | null }
	| { type: 'link'; label: string; url: string };

export interface PortfolioProject {
	id: string;
	slug: string;
	title: string;
	summary: string;
	/**
	 * The v2 ordered body (Issue #1473 / ADR-0018): the author's own
	 * composition — headings, prose, lists, quotes, code, dividers,
	 * media, videos and links in document order. Present only for CMS
	 * records written under the ordered-body contract; `undefined`
	 * means the project renders the six legacy section fields instead.
	 * The migration-artifact cleaners in `exhibit.ts` NEVER apply to
	 * these blocks — they are authored content by definition.
	 */
	bodyBlocks?: readonly PortfolioBodyBlock[];
	/**
	 * The recorded role of the person behind the project, or `null`
	 * when no role is recorded.
	 *
	 * The public contract is TWO states — recorded / not recorded —
	 * because "the role was derived from the facet" is a fact about
	 * the migration, not about the work (Issue #813,
	 * `docs/domain/portfolio/vocabulary.md` §4). The value is passed
	 * through byte-exact; the surfaces decide whether there is
	 * anything to print.
	 */
	role: string | null;
	periodStart: number;
	periodEnd: number | null;
	periodLabel: string | null;
	motivationMd: string;
	architectureMd: string | null;
	constraintsMd: string | null;
	implementationMd: string | null;
	evidenceMd: string | null;
	retrospectiveMd: string | null;
	facets: readonly PortfolioFacet[];
	technologies: readonly string[];
	visibility: PortfolioVisibility;
	status: PortfolioStatus;
	/**
	 * Axis A — what this repository knows about the project's rights.
	 * Never a publication decision: the owner decides that.
	 */
	evidenceStatus: PortfolioEvidenceStatus;
	pinned: boolean;
	displayOrder: number;
	createdAt: number;
	updatedAt: number;
	links: readonly PortfolioLink[];
	media: readonly PortfolioMedia[];
}

/** Options accepted by `listPortfolioProjects`. */
export interface ListPortfolioProjectsOptions {
	/** Filter by facets (any-of). Omit / empty array = all. */
	facets?: readonly PortfolioFacet[];
	/** Cursor returned from a previous page; null / undefined = first page. */
	cursor?: string | null;
	/** Hard cap on returned rows. Defaults to 100. */
	limit?: number;
}

/**
 * Opaque position cursor for cursor-based pagination.
 *
 * Encodes the last row of the previous page in the canonical sort
 * order (`pinned DESC, display_order ASC, updated_at DESC, id ASC`)
 * so the next-page query can resume deterministically.
 *
 * `id` is the final tiebreaker — required for stable ordering
 * because two rows may share every other key.
 */
export interface PortfolioCursor {
	/** pinned (0 or 1). */
	p: number;
	/** display_order. */
	d: number;
	/** updated_at (epoch ms). */
	u: number;
	/** project id. */
	i: string;
}

/**
 * One row of the public project index — the minimal identity a
 * consumer needs to address a project URL (Issue #420 sitemap).
 *
 * Deliberately narrower than `PortfolioProject`: a URL enumerator
 * must not pay for (nor be tempted to serialise) Markdown bodies,
 * links, and media.
 */
export interface PortfolioProjectIndexEntry {
	readonly slug: string;
	/** Epoch milliseconds (`portfolio_project.updated_at`). */
	readonly updatedAt: number;
}

/**
 * Page returned by `listPortfolioProjects`. `nextCursor` is `null`
 * when the caller has reached the end of the result set.
 */
export interface PortfolioListPage {
	readonly projects: readonly PortfolioProject[];
	readonly nextCursor: string | null;
}

/**
 * Public project reference returned by `loadPortfolioAdjacent`.
 *
 * Only `slug` and `title` are needed to render prev/next on the
 * detail surface — full media / links / markdown bodies stay on
 * `loadPortfolioProject`.
 */
export interface PortfolioAdjacentRef {
	readonly slug: string;
	readonly title: string;
}

/**
 * Adjacent project lookup for the detail surface (Issue #77).
 *
 * `prev` is the project that ranks IMMEDIATELY ABOVE the target
 * project in canonical sort order; `next` is the one immediately
 * BELOW. Both are `null` when the target sits at the boundary of
 * the public+published set (no row before / after it).
 * Playable video details instead use a cyclic next video and no prev.
 *
 * Visibility boundary: same as `loadPortfolioProject` — only
 * `status='published' AND visibility='public'` rows are visible,
 * so unlisted / draft / archived rows can never be exposed via
 * the adjacent lookup either.
 */
export interface PortfolioAdjacent {
	readonly prev: PortfolioAdjacentRef | null;
	readonly next: PortfolioAdjacentRef | null;
}

/**
 * Parse the JSON-encoded `facets` / `technologies` columns into
 * typed arrays. Pure function — exercised directly by the test
 * suite. Defensive against malformed JSON: returns empty arrays
 * instead of throwing so a corrupt row doesn't take down the
 * entire list response.
 */
export function parseFacetArray(raw: string): readonly PortfolioFacet[] {
	const parsed = safeJsonArray(raw);
	const out: PortfolioFacet[] = [];
	for (const v of parsed) {
		const r = FacetSchema.safeParse(v);
		if (r.success) out.push(r.data);
	}
	return out;
}

/**
 * Encode a cursor position as a base64url string. Round-trips
 * with `decodeCursor`. Pure function — safe to call from any
 * environment (no Node-specific Buffer polyfill required;
 * `btoa` / `atob` are available in the V8 isolate that runs
 * Cloudflare Workers).
 */
export function encodeCursor(c: PortfolioCursor): string {
	const json = JSON.stringify({ p: c.p, d: c.d, u: c.u, i: c.i });
	// btoa is available in the Cloudflare Workers V8 isolate;
	// fall back to Buffer in Node (tests, scripts) when needed.
	if (typeof btoa === 'function') return base64UrlEncode(json);
	return Buffer.from(json, 'utf8').toString('base64url');
}

/**
 * Decode a cursor string back to a `PortfolioCursor`, or `null`
 * if the input is malformed / signed by a different schema.
 * Pure function. Defensive against tampered input — `list`
 * treats `null` as "start from the first page".
 */
export function decodeCursor(s: string): PortfolioCursor | null {
	let json: string;
	try {
		json =
			typeof atob === 'function'
				? base64UrlDecode(s)
				: Buffer.from(s, 'base64url').toString('utf8');
	} catch {
		return null;
	}
	let parsed: unknown;
	try {
		parsed = JSON.parse(json);
	} catch {
		return null;
	}
	if (!parsed || typeof parsed !== 'object') return null;
	const obj = parsed as Record<string, unknown>;
	if (
		typeof obj.p !== 'number' ||
		typeof obj.d !== 'number' ||
		typeof obj.u !== 'number' ||
		typeof obj.i !== 'string'
	) {
		return null;
	}
	return { p: obj.p, d: obj.d, u: obj.u, i: obj.i };
}

function base64UrlEncode(s: string): string {
	return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlDecode(s: string): string {
	const padded = s.replace(/-/g, '+').replace(/_/g, '/');
	const pad = padded.length % 4 === 0 ? '' : '='.repeat(4 - (padded.length % 4));
	return atob(padded + pad);
}

export function parseTechnologyArray(raw: string): readonly string[] {
	const parsed = safeJsonArray(raw);
	return parsed.filter((v): v is string => typeof v === 'string');
}

function safeJsonArray(raw: string): readonly unknown[] {
	if (!raw) return [];
	try {
		const value = JSON.parse(raw);
		return Array.isArray(value) ? value : [];
	} catch {
		return [];
	}
}

/** Convert snake_case row to camelCase `PortfolioLink`. */
export function rowToLink(row: PortfolioLinkRow): PortfolioLink {
	const kindParse = LinkKindSchema.safeParse(row.kind);
	return {
		id: row.id,
		kind: kindParse.success ? kindParse.data : 'other',
		label: row.label,
		url: row.url,
		displayOrder: row.display_order,
	};
}

/** Convert snake_case row to camelCase `PortfolioMedia`. `url` is null here; the loader fills it. */
export function rowToMedia(row: PortfolioMediaRow): PortfolioMedia {
	return {
		id: row.id,
		r2Key: row.r2_key,
		contentType: row.content_type,
		width: row.width,
		height: row.height,
		alt: row.alt,
		caption: row.caption,
		isCover: row.is_cover === 1,
		displayOrder: row.display_order,
		url: null,
	};
}

/** Convert snake_case row to camelCase `PortfolioProject` (links / media filled by loader). */
export function rowToProject(
	row: PortfolioProjectRow,
	links: readonly PortfolioLink[],
	media: readonly PortfolioMedia[],
): PortfolioProject {
	const visibilityParse = VisibilitySchema.safeParse(row.visibility);
	const statusParse = StatusSchema.safeParse(row.status);
	const evidenceParse = EvidenceStatusSchema.safeParse(row.evidence_status);
	return {
		id: row.id,
		slug: row.slug,
		// Display body, kept byte-exact (Issue #433). This mapping is an
		// identity by construction — the author's bytes are assigned, not
		// computed — so a D1 round-trip cannot re-compose, fold or strip
		// anything, including an NFD spelling of an accented word.
		//
		// The property is pinned by `schema.test.ts` ("display text
		// preservation"), which asserts the code points of the returned
		// value against the row. A runtime `===` guard was previously
		// written here as `assertDisplayTextPreserved(row.title,
		// row.title, …)`; it compared one expression with itself and
		// therefore could never fire, so it proved nothing while reading
		// like a boundary check. If this mapping ever grows a
		// transformation, guard it with `assertDisplayTextPreserved`
		// (`src/i18n/text/unicode.ts`) comparing the RAW row value against the
		// TRANSFORMED value — never the same expression twice.
		title: row.title,
		summary: row.summary,
		// Identity, like `title` / `summary` (Issue #813): `null` stays
		// `null` and a stored string is never trimmed, defaulted or
		// emptied here. Whether there is a role to PRINT is a decision
		// of the surface, not of this mapping.
		role: row.role === null || row.role === '' ? null : row.role,
		periodStart: row.period_start,
		periodEnd: row.period_end,
		periodLabel: row.period_label,
		motivationMd: row.motivation_md,
		architectureMd: row.architecture_md,
		constraintsMd: row.constraints_md,
		implementationMd: row.implementation_md,
		evidenceMd: row.evidence_md,
		retrospectiveMd: row.retrospective_md,
		facets: parseFacetArray(row.facets),
		technologies: parseTechnologyArray(row.technologies),
		visibility: visibilityParse.success ? visibilityParse.data : 'draft',
		status: statusParse.success ? statusParse.data : 'archived',
		// A row that carries no evidence status is treated as
		// `unreviewed`, not as `reviewed`: the safe direction for an
		// unknown is "we do not know", and the surface then says so.
		evidenceStatus: evidenceParse.success ? evidenceParse.data : 'unreviewed',
		pinned: row.pinned === 1,
		displayOrder: row.display_order,
		createdAt: row.created_at,
		updatedAt: row.updated_at,
		links,
		media,
	};
}
