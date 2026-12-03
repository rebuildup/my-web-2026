import { GITHUB_PROJECT_ID_PREFIX } from '../../home/activity/snapshot';
import { compareIsoDates } from '../../home/current/derive';
import { WEIGHT_LEVEL_LABELS } from '../../home/current/source';
import type { CurrentProjectRecord, ProjectWeightLevel } from '../../home/current/types';
import type { PortfolioMedia } from '../../portfolio/schema';

/**
 * `/now` focus band — the editorial "what matters now" selection
 * (Issue #1316).
 *
 * The enumeration below the band answers "what is published"; this
 * module answers "what is the owner actually pointing at". The
 * selection rule is DERIVED, not hand-picked: a named record
 * (never a `gh-` observed row — those are measurements, not
 * declarations) whose owner-written weight level is `primary` or
 * `active` is in focus. The roster already records that judgement
 * (`weightLevel` in `src/home/current/roster.ts`), so the band cannot
 * drift from it: change the level and the band follows.
 *
 * Visual evidence is a separate, committed decision: a record shows
 * its portfolio cover only when `NOW_FOCUS_PORTFOLIO_SLUGS` names a
 * published case study for it. A record without a mapping renders a
 * typographic plate — the band never borrows an unrelated cover to
 * look complete, and a slug that stops resolving simply drops the
 * image (the loader resolves fail-soft).
 */

/** Weight levels that count as "in focus". Fixed order is irrelevant — the published order wins. */
const FOCUS_LEVELS: readonly ProjectWeightLevel[] = ['primary', 'active'];

/** At most this many records take the band; the enumeration keeps the rest reachable. */
export const NOW_FOCUS_LIMIT = 3;

/**
 * record id → published portfolio slug whose cover may illustrate the
 * record. Keys are roster ids; values are `/portfolio/<slug>` slugs.
 * An entry is a CLAIM that the case study is the same work the
 * record names — remove it when that stops being true.
 *
 *   - `my-web-2026` → `my-web-2026`: the platform is its own case
 *     study (the cover is the published top page).
 *   - `after-effects` → `ae-devtools`: the roster's "After Effects"
 *     project is the script/plugin/extension work, and `ae-devtools`
 *     is the published development foundation for exactly that.
 *     Owner confirmation pending — flagged in the Issue #1316 PR.
 */
export const NOW_FOCUS_PORTFOLIO_SLUGS: Readonly<Record<string, string>> = {
	'my-web-2026': 'my-web-2026',
	'after-effects': 'ae-devtools',
};

/** One focus-band entry: the published record plus its resolved evidence. */
export interface NowFocusItem {
	readonly record: CurrentProjectRecord;
	/**
	 * The portfolio cover for the mapped slug, or `null` when the
	 * record has no mapping, the slug did not resolve, or the project
	 * carries no servable media. `null` renders the typographic plate.
	 */
	readonly cover: {
		readonly slug: string;
		readonly title: string;
		readonly media: PortfolioMedia | null;
	} | null;
}

function isGithubObserved(record: CurrentProjectRecord): boolean {
	return record.id.startsWith(GITHUB_PROJECT_ID_PREFIX);
}

function focusLevel(record: CurrentProjectRecord): ProjectWeightLevel | null {
	const level = record.weight?.level?.value;
	return level !== undefined && FOCUS_LEVELS.includes(level) ? level : null;
}

/**
 * The focus selection for a published record set.
 *
 * Input must already be the PUBLISHED list (`selectPublishedProjects`
 * output) so ordering, dedup and the structure gate have run — this
 * function only partitions, it never re-validates.
 */
export function selectNowFocus(
	projects: readonly CurrentProjectRecord[],
): readonly CurrentProjectRecord[] {
	return projects
		.filter((record) => !isGithubObserved(record) && focusLevel(record) !== null)
		.slice(0, NOW_FOCUS_LIMIT);
}

/** The Japanese label of a record's focus level, for the band's meta line. */
export function nowFocusLevelLabel(record: CurrentProjectRecord): string | null {
	const level = record.weight?.level?.value;
	return level === undefined ? null : WEIGHT_LEVEL_LABELS[level];
}

/* -------------------------------------------------------------------------- */
/* The hero's second and third registers (Issue #1266 round-19, g04)          */
/* -------------------------------------------------------------------------- */

/**
 * Round-19 (g04) — the first screen owes THREE readings, not one:
 * the 主軸 roster above (identity + cover), the owner-picked
 * 進行中の案件 as a COMPARABLE progress board, and the 直近の更新
 * as a chronological ledger. The two selections below feed those
 * boards; both are derived from the same published record set, so
 * they can never disagree with the enumerations below.
 */

/** At most this many in-progress records take the progress board. */
export const NOW_PROGRESS_LIMIT = 4;

/** At most this many freshest updates take the recent-updates ledger. */
export const NOW_RECENT_LIMIT = 6;

/**
 * Weight levels that still count as "in progress". `paused` is the
 * owner's own declaration that the work is NOT moving, so it is the
 * one level the board excludes; a record with no declared level is
 * not an owner-picked project and stays out too.
 */
const PROGRESS_LEVELS: readonly ProjectWeightLevel[] = ['primary', 'active', 'side'];

/**
 * The owner-picked in-progress set: NAMED records only (a `gh-*`
 * row is a measurement, not a picked project) whose declared level
 * is one of `PROGRESS_LEVELS`. Published order is kept — the board
 * compares the same records in the same sequence the enumeration
 * below publishes them.
 */
export function selectNowProgress(
	projects: readonly CurrentProjectRecord[],
): readonly CurrentProjectRecord[] {
	return projects
		.filter((record) => {
			if (isGithubObserved(record)) return false;
			const level = record.weight?.level?.value;
			return level !== undefined && PROGRESS_LEVELS.includes(level);
		})
		.slice(0, NOW_PROGRESS_LIMIT);
}

/**
 * The freshest updates across the WHOLE published set — named and
 * GitHub-observed alike, because "what moved last" does not care
 * which provenance measured it. Records without an `updatedOn` fact
 * cannot be ranked and are omitted; ties keep published order (the
 * decorate-sort-undecorate below makes the stability explicit).
 */
export function selectNowRecent(
	projects: readonly CurrentProjectRecord[],
): readonly CurrentProjectRecord[] {
	return projects
		.map((record, index) => ({ record, index }))
		.filter((entry) => entry.record.updatedOn !== undefined)
		.sort((a, b) => {
			const byDate = compareIsoDates(
				b.record.updatedOn?.value ?? '',
				a.record.updatedOn?.value ?? '',
			);
			return byDate !== 0 ? byDate : a.index - b.index;
		})
		.slice(0, NOW_RECENT_LIMIT)
		.map((entry) => entry.record);
}
