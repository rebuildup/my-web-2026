import { z } from 'zod';
import { PORTFOLIO_LINK_KINDS } from '../data/schema.ts';
import { FacetSchema, PORTFOLIO_FACETS, SlugSchema } from '../data/schema.ts';
import { classifyHref, parseMarkdown } from '../markdown/lexer.ts';
import type { MarkdownInline } from '../markdown/lexer.ts';

/**
 * Notion CMS snapshot contract (Issue #765).
 *
 * The Worker never calls Notion. Offline ingest maps pages into
 * `snapshot.json`, which the reader validates before publication.
 * Scheduled reads may refresh existing published page IDs and slugs
 * without publishing new pages or uploading media (Issue #1787).
 * Three rules make that safe:
 *
 *   1. **The reader is the gate, not the writer.** The ingest script is a
 *      convenience; a stale, hand-edited or partially-written file must
 *      still fail closed here. Every structural problem is a refusal to
 *      publish, never a default value.
 *   2. **The record is narrower than the page.** Like
 *      `src/projects/types.ts`, this type deliberately expresses only
 *      what a public surface renders. A Notion property that is not in
 *      this contract does not travel — and a property that *is* here but
 *      has an unknown value is an error, because "unknown option" is a
 *      missing decision, not a variant of "other".
 *   3. **Publication authority stays local.** `status` and `visibility`
 *      are carried as *inputs* from Notion; `src/portfolio/notion/publish.ts`
 *      decides what a public caller may see, and it is the only module
 *      that does (ADR-0018 §2.6).
 *
 * Rights are baked into the snapshot rather than read at request time:
 * `quality/licensing/license-inventory.json` is a repository artefact, not a
 * Worker binding, so the sync script consults it offline and records the
 * verdict per asset. The reader accepts exactly `recorded` and refuses
 * everything else (AGENTS.md §3 legal, fail-closed). Issue #811 revisits
 * that premise on the owner's authority; until its ADR lands, this is
 * what the code does.
 */

export const NOTION_SNAPSHOT_SCHEMA_V1 = 'portfolio-notion-snapshot.v1';
/**
 * The ordered-body contract (Issue #1473, ADR-0018): a record carries
 * the author's own composition as an ordered block list instead of the
 * six fixed sections. `v1` snapshots remain readable — the reader
 * accepts both markers and each record variant validates on its own.
 */
export const NOTION_SNAPSHOT_SCHEMA_V2 = 'portfolio-notion-snapshot.v2';
export const NOTION_SNAPSHOT_SCHEMAS = [
	NOTION_SNAPSHOT_SCHEMA_V1,
	NOTION_SNAPSHOT_SCHEMA_V2,
] as const;

const digest = z.string().regex(/^sha256:[0-9a-f]{64}$/u);
const isoInstant = z.string().refine((value) => !Number.isNaN(Date.parse(value)), {
	message: 'not an ISO 8601 instant',
});

/** The six narrative sections the public page renders, in page order. */
export const NOTION_SECTIONS = [
	'motivation',
	'architecture',
	'constraints',
	'implementation',
	'evidence',
	'retrospective',
] as const;

export const NotionLinkSchema = z.object({
	// The vocabulary is `src/portfolio/data/schema.ts#PORTFOLIO_LINK_KINDS`, not a
	// second list: a Notion link kind this surface cannot render is an error
	// at map time rather than a silently mislabelled link at render time.
	kind: z.enum(PORTFOLIO_LINK_KINDS),
	label: z.string().max(200).nullable(),
	url: z.string().url(),
	displayOrder: z.number().int().min(0),
});

/**
 * One media reference. `rights` is the offline verdict, not a permission
 * the snapshot grants: `unrecorded` is rendered as "no URL", never as a
 * hint to try.
 */
export const NotionMediaSchema = z.object({
	// A key is an object name, never a URL (Issue #889): `://`, `?`, `#`
	// and whitespace are exactly how an expiring Notion address would
	// disguise itself as one. The ingest checks the same rule before it
	// writes (`checkSnapshotShape`); the reader checks it again because
	// the reader is the gate, not the writer.
	r2Key: z
		.string()
		.min(1)
		.max(512)
		.refine((key) => key.startsWith('portfolio/') && !/[:?#\s]/u.test(key), {
			message: 'a plain portfolio object key, never a URL',
		}),
	contentType: z.string().min(3).max(128),
	width: z.number().int().positive().nullable(),
	height: z.number().int().positive().nullable(),
	alt: z.string().max(500),
	caption: z.string().max(500).nullable(),
	isCover: z.boolean(),
	displayOrder: z.number().int().min(0),
	rights: z.enum(['recorded', 'unrecorded']),
});

/**
 * One block of the v2 ordered body (Issue #1473). Mirrors
 * `PortfolioBodyBlock` in `src/portfolio/data/schema.ts` except that
 * `media` carries the record-local image INDEX here — `publish.ts`
 * resolves it to the `r2Key` the merged project media list carries.
 * The index form is what the snapshot can prove: the ingest knows the
 * document position, and the contract refuses an index that names no
 * media row.
 */
export const NotionBodyBlockSchema = z.discriminatedUnion('type', [
	z.object({
		type: z.literal('heading'),
		level: z.union([z.literal(1), z.literal(2), z.literal(3)]),
		text: z.string().min(1).max(500),
	}),
	z.object({ type: z.literal('paragraph'), markdown: z.string().min(1).max(20000) }),
	z.object({ type: z.literal('quote'), markdown: z.string().min(1).max(20000) }),
	z.object({
		type: z.literal('list'),
		ordered: z.boolean(),
		items: z.array(z.string().min(1).max(2000)).min(1).max(200),
	}),
	z.object({
		type: z.literal('code'),
		language: z.string().max(40),
		code: z.string().min(1).max(50000),
	}),
	z.object({ type: z.literal('divider') }),
	z.object({ type: z.literal('media'), index: z.number().int().min(0) }),
	z.object({
		type: z.literal('video'),
		url: z.string().url().max(2000),
		label: z.string().max(500).nullable(),
	}),
	z.object({
		type: z.literal('link'),
		label: z.string().min(1).max(500),
		url: z.string().url().max(2000),
	}),
]);

const NotionRecordBase = {
	/** Notion page id. The stable join key; the slug may be re-authored. */
	pageId: z.string().min(1).max(64),
	slug: SlugSchema,
	title: z.string().min(1).max(300),
	summary: z.string().max(2000),
	role: z.string().max(200),
	periodStart: z.number().int().min(1900).max(2200),
	periodEnd: z.number().int().min(1900).max(2200).nullable(),
	periodLabel: z.string().max(80).nullable(),
	facets: z.array(FacetSchema).max(PORTFOLIO_FACETS.length),
	technologies: z.array(z.string().max(80)).max(64),
	/** Inputs only — `publish.ts` decides whether they mean "public". */
	status: z.enum(['draft', 'published', 'archived']),
	visibility: z.enum(['public', 'unlisted', 'draft']),
	pinned: z.boolean(),
	displayOrder: z.number().int().min(0),
	links: z.array(NotionLinkSchema).max(32),
	media: z.array(NotionMediaSchema).max(32),
	/** Notion's `last_edited_time`. Drives the "last synced" display. */
	editedAt: isoInstant,
} as const;

/** v1 record: the six fixed narrative sections. */
export const NotionV1RecordSchema = z.object({
	...NotionRecordBase,
	sections: z.object({
		motivation: z.string(),
		architecture: z.string().nullable(),
		constraints: z.string().nullable(),
		implementation: z.string().nullable(),
		evidence: z.string().nullable(),
		retrospective: z.string().nullable(),
	}),
});

/**
 * v2 record: the ordered body. A `media` block's `index` must name a
 * row of THIS record's `media` array — the superRefine is the
 * fail-closed half of the contract: an ordered body that points at a
 * nonexistent image is a broken page, not a smaller page.
 */
export const NotionV2RecordSchema = z
	.object({
		...NotionRecordBase,
		body: z.array(NotionBodyBlockSchema).min(1).max(500),
	})
	.superRefine((record, ctx) => {
		record.body.forEach((block, index) => {
			if (block.type === 'media' && block.index >= record.media.length) {
				ctx.addIssue({
					code: 'custom',
					message: `body[${index}] media index ${block.index} has no media row`,
				});
			}
		});
	});

export const NotionRecordSchema = z.union([NotionV1RecordSchema, NotionV2RecordSchema]);

export const NotionSnapshotSchema = z
	.object({
		schema: z.enum(NOTION_SNAPSHOT_SCHEMAS),
		source: z.object({
			/**
			 * The configured Notion object id — a database id or a data source id
			 * (`idKind` says which). Never the workspace id, never a token.
			 */
			databaseId: z.string().min(1).max(64),
			/**
			 * Which kind `databaseId` names (Issue #765). Notion's data-source
			 * model gives an operator two ids for one portfolio table, and the
			 * value people copy is usually the data source. Absent means the
			 * snapshot predates this field or was hand-authored — never that it
			 * names a database: an unknown kind is recorded as unknown, never guessed.
			 */
			idKind: z.enum(['database', 'data_source']).optional(),
			/** Capabilities actually exercised, so the ledger can be measured. */
			capabilities: z.array(z.enum(['read_content', 'read_user_information'])).max(4),
			fetchedAt: isoInstant,
			/** Where the content came from, for a human reading a stale page. */
			sourceUrl: z.string().url().nullable(),
		}),
		/** `unavailable` keeps the last known records but says so out loud. */
		availability: z.enum(['public', 'unavailable']),
		unavailableReason: z.string().max(200).nullable(),
		observedAt: isoInstant,
		contentDigest: digest,
		records: z.array(NotionRecordSchema).max(500),
	})
	.superRefine((snapshot, ctx) => {
		// The marker and the record shape must agree: a v2 snapshot is
		// ordered bodies all the way down, a v1 snapshot is sections.
		// A mixed file is a hand edit or a broken ingest — refuse it.
		const wantsBody = snapshot.schema === NOTION_SNAPSHOT_SCHEMA_V2;
		snapshot.records.forEach((record, index) => {
			const hasBody = 'body' in record;
			if (hasBody !== wantsBody) {
				ctx.addIssue({
					code: 'custom',
					message: `records[${index}] shape does not match schema ${snapshot.schema}`,
				});
			}
		});
	});

export type NotionMedia = z.infer<typeof NotionMediaSchema>;
export type NotionRecord = z.infer<typeof NotionRecordSchema>;
export type NotionSnapshot = z.infer<typeof NotionSnapshotSchema>;

/**
 * What the reader hands back. A snapshot that does not validate is
 * `null` — the same shape `src/home/feed/live/state.ts` uses, and for the
 * same reason: a caller that gets an empty list cannot tell "no CMS
 * records" from "the CMS file is broken", and the two must not render
 * the same way.
 */
export interface ReadSnapshot {
	readonly availability: NotionSnapshot['availability'];
	readonly unavailableReason: string | null;
	readonly fetchedAt: string;
	readonly observedAt: string;
	readonly records: readonly NotionRecord[];
}

/**
 * Validate an unknown value as a snapshot.
 *
 * `null` means "cannot be trusted" — wrong schema version, malformed
 * field, an unknown facet. It never means "use the defaults": every
 * default in this contract is a published decision, and a broken file
 * must not inherit one.
 */
export function parseSnapshot(value: unknown): ReadSnapshot | null {
	const parsed = NotionSnapshotSchema.safeParse(value);
	if (!parsed.success) return null;
	const snapshot = parsed.data;
	// `unavailable` without a reason is a state nobody can act on, and a
	// reason without `unavailable` would render an explanation for a state
	// the page is not in.
	if (snapshot.availability === 'unavailable' && snapshot.unavailableReason === null) return null;
	if (snapshot.availability === 'public' && snapshot.unavailableReason !== null) return null;
	return {
		availability: snapshot.availability,
		unavailableReason: snapshot.unavailableReason,
		fetchedAt: snapshot.source.fetchedAt,
		observedAt: snapshot.observedAt,
		records: snapshot.records,
	};
}

/**
 * Schema-only parse of a `portfolio_publication` payload. Unlike
 * `publishedRecords` this applies NO approval rules, so the caller can
 * still compute `publicationDigest` over a payload the current
 * deployment's rules reject — the digest is what separates "an old
 * generation this release no longer approves" (rebase) from "a row
 * whose label does not match its own content" (corruption).
 */
export function parsePublicationRecords(value: unknown): NotionRecord[] | null {
	const result = z.array(NotionV2RecordSchema).safeParse(value);
	return result.success ? result.data : null;
}

/**
 * Link destinations reachable through a v2 record's Markdown body.
 *
 * `paragraph`, `quote` and `list` blocks render through
 * `parseMarkdown` (`PortfolioBody.tsx`), so an inline `[text](url)`
 * inside them produces a real anchor — the same destination class the
 * `link` / `video` blocks carry, policed by the same approved-set
 * rule in `publishedRecords`. `code` stays literal and `heading.text`
 * is plain text in both render paths, so neither contributes.
 */
function inlineHrefs(inlines: readonly MarkdownInline[]): string[] {
	const hrefs: string[] = [];
	for (const node of inlines) {
		if (node.kind === 'link') hrefs.push(node.href);
		else if ('children' in node && node.children) hrefs.push(...inlineHrefs(node.children));
	}
	return hrefs;
}

function markdownHrefs(markdown: string): string[] {
	const hrefs: string[] = [];
	for (const block of parseMarkdown(markdown)) {
		if (block.kind === 'list') {
			for (const item of block.items) hrefs.push(...inlineHrefs(item));
		} else if ('children' in block) {
			hrefs.push(...inlineHrefs(block.children));
		}
	}
	return hrefs;
}

/**
 * Every Markdown link href a v2 body can render, extracted with the
 * same lexer the renderer uses. List items are joined into the same
 * source `PortfolioBody` builds (`- item` / `1. item` lines) so the
 * parse sees identical input.
 */
function bodyMarkdownHrefs(body: readonly z.infer<typeof NotionBodyBlockSchema>[]): string[] {
	const hrefs: string[] = [];
	for (const block of body) {
		if (block.type === 'paragraph') hrefs.push(...markdownHrefs(block.markdown));
		else if (block.type === 'quote') hrefs.push(...markdownHrefs(`> ${block.markdown}`));
		else if (block.type === 'list')
			hrefs.push(
				...markdownHrefs(
					block.items.map((item, i) => `${block.ordered ? `${i + 1}.` : '-'} ${item}`).join('\n'),
				),
			);
	}
	return hrefs;
}

/**
 * The origin `classifyHref` resolves relative Markdown hrefs against —
 * the same default the body renderer uses (`Markdown.tsx`,
 * `markdown/notion.ts`, ADR-0014).
 */
const PUBLIC_SITE_ORIGIN = 'https://rebuildup.dev';

/**
 * Validate a D1 `portfolio_publication` payload against the approved
 * record set bundled in this deployment (Issue #1787).
 *
 * The scheduled writer may refresh authoring content without a
 * redeploy, but it may only restate what the deployment already
 * approves: the same page ids and slugs in the same order, still
 * `published` + `public`, with unchanged media evidence (key, rights,
 * content type, dimensions, cover, order), unchanged video
 * destinations, and link destinations drawn only from the set the
 * bundled record already approves. Anything else — a missing or extra
 * record, a draft, a different slug, rewritten media, a non-HTTPS
 * link or a destination the deployment never approved — is a
 * refusal (`null`), and the reader falls back to the previous
 * generation or the bundled snapshot.
 */
export function publishedRecords(
	value: unknown,
	approved: readonly NotionRecord[],
): NotionRecord[] | null {
	const result = z.array(NotionV2RecordSchema).safeParse(value);
	if (!result.success || !approved.length || result.data.length !== approved.length) return null;
	const records = result.data;
	for (const [index, record] of records.entries()) {
		const base = approved[index];
		if (
			!base ||
			!('body' in base) ||
			base.pageId !== record.pageId ||
			base.slug !== record.slug ||
			base.status !== 'published' ||
			base.visibility !== 'public' ||
			record.status !== 'published' ||
			record.visibility !== 'public'
		)
			return null;
		if (
			record.media.length !== base.media.length ||
			record.media.some((m, i) => {
				const old = base.media[i];
				return (
					!old ||
					m.r2Key !== old.r2Key ||
					m.rights !== old.rights ||
					m.contentType !== old.contentType ||
					m.width !== old.width ||
					m.height !== old.height ||
					m.isCover !== old.isCover ||
					m.displayOrder !== old.displayOrder
				);
			})
		)
			return null;
		const videos = (blocks: typeof record.body) =>
			blocks.flatMap((b) => (b.type === 'video' ? [b.url] : [])).sort();
		if (JSON.stringify(videos(record.body)) !== JSON.stringify(videos(base.body))) return null;
		const videoLinks = (r: NotionRecord) =>
			r.links
				.filter((link) => link.kind === 'video')
				.map((link) => link.url)
				.sort();
		if (JSON.stringify(videoLinks(record)) !== JSON.stringify(videoLinks(base))) return null;
		// Video destinations are pinned exactly above. Every other
		// outbound destination — `links` rows and `link` body blocks —
		// may be added, removed or reordered by an edit, but may only
		// point at a URL the bundled record already carries: a sync
		// refresh cannot introduce a destination the deployment never
		// approved.
		const approvedDestinations = new Set<string>();
		for (const link of base.links) approvedDestinations.add(link.url);
		for (const block of base.body) {
			if (block.type === 'link' || block.type === 'video') approvedDestinations.add(block.url);
		}
		// Inline Markdown links render as real anchors through the same
		// lexer the body uses, so their normalized destinations join the
		// approved set too — a refresh may move an approved link but
		// never point it somewhere the bundle never carried.
		for (const href of bodyMarkdownHrefs(base.body)) {
			const verdict = classifyHref(href, PUBLIC_SITE_ORIGIN);
			if (verdict.outcome === 'allowed') approvedDestinations.add(verdict.href);
		}
		for (const link of [
			...record.links,
			...record.body.filter((b) => b.type === 'link' || b.type === 'video'),
		]) {
			const u = new URL(link.url);
			if (u.protocol !== 'https:' || u.username || u.password) return null;
			if (!approvedDestinations.has(link.url)) return null;
		}
		// The candidate's own Markdown links go through the same gate,
		// normalized the same way the approved set was built. A
		// destination `classifyHref` blocks renders as inert visible
		// text — it is not a destination, so it is not a refusal here.
		for (const href of bodyMarkdownHrefs(record.body)) {
			const verdict = classifyHref(href, PUBLIC_SITE_ORIGIN);
			if (verdict.outcome !== 'allowed') continue;
			if (!approvedDestinations.has(verdict.href)) return null;
		}
	}
	return records;
}

/**
 * The generation identifier stored beside a payload: the SHA-256 of
 * the schema-normalized record list in deployment order. Whitespace
 * differences in the stored JSON do not change it; content
 * differences do, up to SHA-256's own collision resistance — this
 * function adds no stronger guarantee.
 */
export async function publicationDigest(records: readonly NotionRecord[]): Promise<string> {
	const bytes = new TextEncoder().encode(JSON.stringify(records));
	const digest = await crypto.subtle.digest('SHA-256', bytes);
	return `sha256:${Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')}`;
}
