/**
 * About — type surface.
 *
 * The `/about` page is **narrative-led**: identity → interests →
 * experience → current → future. The narrative copy
 * (`identity`, `interests`, `current`, `future`, `externalHandles`)
 * lives in `src/about/profile/data.ts` as the repo-controlled source of
 * truth. The `experience` subset is a curated list of `PortfolioProject`
 * slugs that resolves through `src/portfolio/load.ts` so the public
 * visibility boundary enforced there is preserved by construction.
 *
 * Cross-references:
 *   - `docs/decisions/about-cv-contact.md` — surface decision.
 *   - `docs/personal/domain.md` §11 narrative invariants (no
 *     fabricated affordances, no skill percentages, no current
 *     metrics as current value).
 *   - ADR-0008 obligation-oriented — `about` is its own obligation;
 *     it does not import from `home`, `routes`, `http`, or
 *     `cloudflare` (enforced by `scripts/check/repo/architecture.mjs`).
 */

import type { PortfolioProject } from '../../portfolio/data/schema.ts';
import type { CareerEntry } from './career.ts';
import type { SkillEntry } from './skills.ts';

/**
 * Identity cluster — name, current handle, current role, and the
 * canonical external handle list. Rendered as the page hero so
 * visitors land on "who is this person" within the first viewport.
 *
 * `name` and `handles` are required fields; the page fails to load
 * if either is missing rather than degrading silently. The visitor
 * page is fail-closed (decision §「How to apply」).
 */
export interface AboutIdentity {
	readonly name: string;
	readonly handle: string;
	readonly role: string;
	readonly lead: string;
	readonly secondary: string | null;
	/**
	 * Latin-script name parts for the `profile:first_name` /
	 * `profile:last_name` Open Graph meta (Issue #1000). `name` is a
	 * bilingual display string and cannot be split reliably, so the
	 * route derives the meta from these fields and omits it entirely
	 * when they are absent — a snapshot change can never leave a stale
	 * literal behind.
	 */
	readonly firstName?: string;
	readonly lastName?: string;
	/**
	 * The Japanese-script name alone (Issue #1340). `name` is a
	 * bilingual display string (`木村友亮 / Yusuke Kimura`); the
	 * poster hero sets the JA name at display scale and needs the
	 * Japanese half WITHOUT the latin half, which a `' / '` split
	 * would only guess at. Optional: when absent the hero falls
	 * back to `name` and omits the latin line's counterpart.
	 */
	readonly nameJa?: string;
}

/**
 * An interest throughline — the conceptual spine that connects
 * portfolio items. The page renders each throughline as a single
 * line so the visitor can see *why* the projects sit next to
 * each other in the experience section below.
 */
export interface AboutInterest {
	readonly title: string;
	readonly description: string;
	/**
	 * The published works that embody this throughline, as portfolio
	 * slugs (round-28 review, Issue #1266 — g01). The round-28 review
	 * found the mid-page read as three sequential chapters the reader
	 * had to re-connect by hand; printing the 興味 → 作品 edge at BOTH
	 * ends (the interest names its works here, the work names its
	 * throughlines in the Experience chapter) is what makes the
	 * linkage visible on the paper instead of in the reader's head.
	 *
	 * Slugs that do not resolve to a public project are skipped at
	 * render time — this list claims direction, never visibility.
	 */
	readonly works?: readonly string[];
}

/**
 * A single external handle (finds-me-elsewhere footer).
 *
 * `href` MUST be absolute — the footer is the canonical "this is
 * where else I am reachable" surface, and a relative href would
 * resolve under `https://rebuildup.dev/...`, which is wrong.
 */
export interface AboutExternalHandle {
	readonly label: string;
	readonly href: string;
}

/**
 * Repo-controlled narrative copy. Lives in `data.ts`; types here.
 * `experienceSlugs` is the ordered narrative subset of portfolio
 * projects. Order is narrative (the order in which the visitor
 * should read them), NOT the canonical sort order produced by
 * `listPortfolioProjects`. The loader resolves each slug to a
 * `PortfolioProject` and discards slugs that are no longer public.
 */
export interface AboutData {
	readonly identity: AboutIdentity;
	readonly interests: readonly AboutInterest[];
	readonly experienceSlugs: readonly string[];
	readonly current: readonly string[];
	readonly future: {
		readonly active: readonly string[];
		readonly parked: readonly string[];
	};
	readonly externalHandles: readonly AboutExternalHandle[];
}

/**
 * Full about snapshot returned to the route. `experience` is the
 * `PortfolioProject[]` resolved from `experienceSlugs` in narrative
 * order; slugs that resolve to `null` (unpublished / unknown) are
 * silently dropped — the visitor page must not surface affordances
 * the data layer no longer backs.
 */
export interface AboutPageData {
	readonly identity: AboutIdentity;
	readonly interests: readonly AboutInterest[];
	readonly skills: readonly SkillEntry[];
	readonly experience: readonly PortfolioProject[];
	readonly career: readonly CareerEntry[];
	readonly current: readonly string[];
	readonly future: {
		readonly active: readonly string[];
		readonly parked: readonly string[];
	};
	readonly externalHandles: readonly AboutExternalHandle[];
}
