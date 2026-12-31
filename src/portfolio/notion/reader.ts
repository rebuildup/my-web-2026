import { isPublishedProject } from '../../i18n/router/publication.ts';
import type { PortfolioProject } from '../data/schema.ts';
import {
	type ReadSnapshot,
	parseSnapshot,
	publicationDigest,
	publishedRecords,
} from './contract.ts';
import { hasPublishedMediaKey, publicProjects } from './publish.ts';
import snapshotDocument from './snapshot.json';

/**
 * The snapshot the Worker bundles (Issue #765).
 *
 * Vite inlines the committed file at build time, and the request path
 * reads it synchronously. Offline ingest may refresh already published
 * pages on a schedule (Issue #1787, ADR-0018 §2.2); the Worker still
 * never calls Notion — the scheduled writer publishes an atomic
 * `portfolio_publication` generation in D1 that this reader validates
 * against the bundled record set before it may replace the bundle.
 *
 * The committed snapshot used to be an **empty, `unavailable`** placeholder,
 * so a checkout that had never run the sync contributed zero projects. On
 * 2026-11-05 the owner published every page in the authoring database and
 * the ingest ran against it (re-run 2026-11-06, Issue #913, after drafting
 * the nine test-fixture pages), so what ships now is the real record set.
 * The properties that made the placeholder safe still hold, and are what
 * the contract tests pin: the file is validated by the same gate the Worker
 * applies, a record that fails it publishes nothing (`null` → empty), and
 * only `published` + `public` records ever leave `publicProjects`. A
 * contributor with no token still needs no token: the file is committed,
 * not fetched at build time. The `unavailable` / reason pair stays carried
 * in the snapshot rather than being flattened into "zero records", so a
 * surface that wants to say so can; no shipped surface renders it yet,
 * because that is a public-copy change (ADR-0018 §2.5).
 *
 * The bundle is the FALLBACK publication, not the only one: a verified
 * `portfolio_publication` generation in D1 may replace it at request
 * time (`readPublication`, Issue #1787), but only for records this
 * same bundled set already approves.
 *
 * Parsing happens once at module load. A snapshot that does not validate
 * becomes `null`, and every consumer treats `null` as "publish nothing
 * from the CMS" — the same fail-closed rule `src/home/feed/live/state.ts`
 * applies to its own file.
 */

const PARSED: ReadSnapshot | null = parseSnapshot(snapshotDocument);
const SELECTED: ReadSnapshot | null = PARSED && {
	...PARSED,
	records: PARSED.records.filter((record) => isPublishedProject(record.slug)),
};

/**
 * Public projects the CMS contributes.
 *
 * Empty when the snapshot is absent or invalid. `unavailable` does *not*
 * empty it: the last known records stay published while the snapshot says
 * the source could not be reached, because deleting pages a visitor
 * bookmarked is a worse failure than showing yesterday's text
 * (ADR-0018 §2.5).
 */
export function notionProjects(): readonly PortfolioProject[] {
	return publicProjects(SELECTED);
}

export interface PublicationRead {
	readonly projects: readonly PortfolioProject[];
	readonly generation: string;
}

/**
 * The CMS publication the Worker should serve right now (Issue #1787).
 *
 * One `portfolio_publication` row carries the current and previous
 * generation. Each candidate payload must pass `publishedRecords`
 * against the bundled `SELECTED` set AND its `generation` column must
 * equal `publicationDigest` of those records — a payload that parses
 * but does not match its own digest is corrupt, not newer. A corrupt
 * current generation falls through to the previous one; if neither
 * verifies, the bundled snapshot answers. A missing table/row or a DB
 * error is NOT swallowed here: callers decide whether the read is
 * optional (loader fallbacks) or fatal (boundary).
 */
export async function readPublication(db?: D1Database): Promise<PublicationRead> {
	const bundled: PublicationRead = {
		projects: notionProjects(),
		generation: await publicationDigest(SELECTED?.records ?? []),
	};
	if (!db || !SELECTED) return bundled;
	const row = await db
		.prepare(
			'SELECT generation, payload, previous_generation, previous_payload FROM portfolio_publication WHERE id = 1',
		)
		.first<{
			generation: string;
			payload: string;
			previous_generation: string | null;
			previous_payload: string | null;
		}>();
	if (!row) return bundled;
	for (const [generation, payload] of [
		[row.generation, row.payload],
		[row.previous_generation, row.previous_payload],
	] as const) {
		if (!generation || !payload) continue;
		try {
			const records = publishedRecords(JSON.parse(payload), SELECTED.records);
			if (records && (await publicationDigest(records)) === generation)
				return { projects: publicProjects({ ...SELECTED, records }), generation };
		} catch {
			// A corrupt payload is not a publication: try the previous generation.
		}
	}
	return bundled;
}

/**
 * Public projects the CMS contributes, honouring a verified D1
 * `portfolio_publication` generation when one exists (Issue #1787).
 */
export async function publishedProjects(db?: D1Database): Promise<readonly PortfolioProject[]> {
	return (await readPublication(db)).projects;
}

/**
 * May this `portfolio/notion/…` object be served right now?
 *
 * The CMS half of the `/media/<key>` approval (Issue #889): a
 * content-addressed image has no D1 `portfolio_media` row, so the D1
 * query cannot be what approves it. The bundled snapshot is the only
 * input, and the decision is `hasPublishedMediaKey` — the publication
 * rule the page already uses. There is still no fetch, no token and no
 * provider host here (see `runtime-boundary.test.ts`): the snapshot is a
 * committed file Vite inlines.
 */
export function isPublishedNotionMediaKey(key: string): boolean {
	return hasPublishedMediaKey(SELECTED, key);
}
