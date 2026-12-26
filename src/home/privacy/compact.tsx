import { css } from '../../../styled-system/css';
import { Container } from '../../editorial/primitives/layout/Container.tsx';
import { linkAccent, noteSansSmBody } from '../../editorial/primitives/type/shared-styles.ts';
import type { BilingualText } from '../../privacy/data-lifecycle.ts';

/**
 * The compact data-notice pointer for public pages that are not the
 * home footer (Issue #370).
 *
 * Where the copy lives
 * --------------------
 * The sentences are NOT written here. They arrive as props projected
 * by `getCompactPrivacyNotice` (`src/home/privacy/load.ts`), which
 * reads `PUBLIC_COMPACT_DATA_NOTICE` from `src/privacy/data-lifecycle.ts`
 * — the obligation that owns the published wording. This component
 * only decides the shape: one muted line at the foot of the page,
 * ending in a link to the full notice on the privacy page.
 *
 * Issue #1593 compacted that wording at its single source: the line
 * now carries only what a visitor needs before acting (the reaction
 * is recorded, the identifier cookie is issued, analytics does not
 * run until consent) and delegates the storage detail (what is
 * stored where, for how long) to the linked 「データと保持期間」
 * notice. This file needed no change to its shape — the pointer got
 * shorter because the projected sentence did.
 *
 * Why a pointer and not the registry
 * ----------------------------------
 * `PrivacyNotice` renders the whole `<details>` registry and belongs
 * to the privacy page. Duplicating it on five more pages would
 * repeat ~6 definition rows of retention prose in every document;
 * dropping it entirely is what Issue #370 reports — a visitor who
 * records a reaction on `/about` gets the `mw_actor_id` cookie and a
 * D1 row with no on-page explanation. The one-line pointer keeps the
 * claim next to the surface that causes it and sends the reader to
 * the single full notice (`/privacy#data-notice`).
 *
 * Fail-closed
 * -----------
 * The component renders the projected copy and nothing else: it
 * imports the registry for TYPES only (`import type` is erased), so
 * no `pending` entry, evidence pointer or classification field can
 * reach the markup through this surface.
 *
 * Language of parts
 * -----------------
 * Same contract as `PrivacyNotice`: the document language is `ja`,
 * so Japanese passages carry no `lang` and every English passage is
 * wrapped in `lang="en"` (`src/i18n/locale/parts.ts`).
 */
export interface PrivacyNoticeCompactProps {
	readonly statement: BilingualText;
	readonly linkLabel: BilingualText;
	/**
	 * `bare` renders only the notice line — no band padding, no
	 * `Container` — for callers that already provide the page
	 * container (e.g. a footer fine-print slot, Issue #1296/#1298).
	 * Default `false` keeps the standalone band every existing
	 * caller relies on.
	 */
	readonly bare?: boolean;
}

export function PrivacyNoticeCompact({
	statement,
	linkLabel,
	bare = false,
}: PrivacyNoticeCompactProps) {
	const line = (
		<p className={css(noteSansSmBody)}>
			{statement.ja}
			<span lang="en"> {statement.en}</span>
			{' — '}
			<a href="/privacy#data-notice" className={css(linkAccent)}>
				{linkLabel.ja}
				<span lang="en"> {linkLabel.en}</span>
			</a>
		</p>
	);
	if (bare) {
		return (
			<div data-privacy-notice="compact" data-privacy-notice-bare="true">
				{line}
			</div>
		);
	}
	return (
		<div
			data-privacy-notice="compact"
			className={css({
				paddingBlock: '10',
			})}
		>
			<Container>{line}</Container>
		</div>
	);
}
