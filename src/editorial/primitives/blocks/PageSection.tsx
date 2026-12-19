import type { ReactNode } from 'react';
import { css, cva, cx } from '../../../../styled-system/css';
import { Container, type ContainerVariant } from '../layout/Container.tsx';
import { type SectionTone, SectionToneContext, toneRebinds } from '../type/tone-styles.ts';

/**
 * PageSection — the only owner of section-level surface decisions
 * (ADR-0022 C-1/C-3, layout-system.md §3–§4).
 *
 * Owns: the `<section>` element, `aria-labelledby` wiring, the rhythm
 * `paddingBlock`, the `tone` surface (with its ink rebinding), and an
 * optional full-width hairline separator. Renders `Container`
 * internally (Issue #1517, DS-1). Issue #1562 re-anchors every section
 * decision to the Home standard (`src/routes/index.tsx`, the only
 * visual reference the owner approved):
 *
 * - **Content measure** — Home composes every section on the 800 px
 *   reading measure (`min({sizes.measure}, 100% - var(--gutter) * 2)`,
 *   `src/routes/index.tsx:1331-1332`), so the default
 *   `containerVariant` is now `default` (800 px). The 1024 px page
 *   canvas stays available as the explicit `wide` opt-in for
 *   utility / index surfaces — a page picks the width by meaning,
 *   never by setting its own max-width.
 * - **Full-bleed band vs content** — Home's band (`#works`) spans the
 *   viewport (`gridColumn: '1 / -1'`, `src/routes/index.tsx:1334`)
 *   while its content re-applies the 800 px measure
 *   (`src/routes/index.tsx:439`). The section element is that band:
 *   it always spans the viewport, the tone plate and the separator
 *   with it, and only the inner `Container` is width-capped.
 * - **Separator** — Home separates sections by whitespace alone; its
 *   single full-width hairline is the footer band's
 *   `borderTopWidth: '1px'` + `border.subtle`
 *   (`src/routes/index.tsx:735-738`). `separator` stays an opt-in
 *   rendering exactly that hairline — never a default.
 *
 * Feature code composes inside it; it never sets section padding,
 * page background or a section-separating rule by hand.
 */

export type SectionRhythm = 'hero' | 'body' | 'feature' | 'closing';

export interface PageSectionProps {
	/** Surface tone — closed vocabulary, see `tone-styles.ts`. */
	tone?: SectionTone;
	/**
	 * Rhythm role. `hero` is the page entry (one per page); `body` and
	 * `closing` share the standard beat. The beat comes from the
	 * section's role, never its density.
	 */
	rhythm?: SectionRhythm;
	/**
	 * `id` of the section's heading element. Pairs with
	 * `SectionHeading`'s `id` prop to wire `aria-labelledby`.
	 */
	labelledBy?: string;
	/**
	 * Semantic section name emitted as `data-section` (ADR-0023 §3).
	 * Lets the composition lint classify sections by meaning
	 * (`now`, `sponsored`, `contact`, …) instead of guessing from
	 * styles. Optional; absent means "unclassified".
	 */
	name?: string;
	/** `aria-label` for sections with no heading element (mutually exclusive with `labelledBy`). */
	label?: string;
	/** Anchor `id` for in-page links (e.g. `#keyboard-layers`). */
	id?: string;
	/** Full-width hairline above the section (e.g. before a closing band). */
	separator?: boolean;
	/** `data-testid` hook for browser/integration selectors. */
	testId?: string;
	/**
	 * The semantic content width the section's content composes on
	 * (Issue #1522). Issue #1562 aligns the default with Home: every
	 * Home section composes on the 800 px reading measure
	 * (`src/routes/index.tsx:1331-1333` — the grid's centre column is
	 * `min({sizes.measure}, …)`), so the default is now `default`.
	 * Utility / index surfaces opt into the 1024 px canvas with
	 * `wide`; the tone plate and the separator stay full-bleed
	 * regardless, because they belong to the section, not to the
	 * content column (Home's band keeps its 800 px content inside the
	 * full-bleed span — `src/routes/index.tsx:439`).
	 */
	containerVariant?: ContainerVariant;
	className?: string;
	children?: ReactNode;
}

// Issue #1562 — the rhythm roles re-anchor to Home's beat ladder.
// Home separates sections by whitespace alone: one beat of
// `rowGap: { base: '6', md: '8' }` between siblings
// (`src/routes/index.tsx:1335`), the hero carries its own
// `paddingBlock: { base: '6', md: '10' }`
// (`src/routes/index.tsx:420`), and the page closes with a
// `paddingBlockEnd: { base: '6', md: '10' }` breath
// (`src/routes/index.tsx:1336`). PageSection owns the beat through
// its own `paddingBlock` (layout-system.md §6 — the beat is never a
// hand-set margin), so:
//
// - `hero` takes Home's hero padding verbatim (`6 / 10`).
// - `body` / `closing` take HALF the Home beat on each side
//   (`3 / 4`): two adjacent sections then separate by exactly one
//   Home beat (24 / 32 px) — the same visual rhythm Home's `rowGap`
//   produces — while a section standing alone keeps a minimum of
//   breathing room. `closing` shares the body beat, as it did before;
//   the page-end breath (`paddingBlockEnd 6 / 10`) stays with the
//   page, as it is on Home.
// - `feature` is the deliberate rhythm change (ADR-0023 §3) — a full
//   Home beat on each side (`6 / 8`), twice the body half-beat, so a
//   section whose role earns it visibly breathes larger. Consecutive
//   `feature` sections are a review finding (layout-system.md §3).
//
// The responsive step moves from `lg` to `md` with the same change:
// Home's beat expressions step at `md`
// (`src/routes/index.tsx:1335`, `:420`).
const RHYTHM_PADDING: Record<SectionRhythm, { base: string; md: string }> = {
	hero: { base: '6', md: '10' },
	body: { base: '3', md: '4' },
	// ADR-0023 §3: `feature` is the deliberate rhythm change — a larger
	// beat for a section whose role earns it. Consecutive `feature`
	// sections are a review finding (layout-system.md §3).
	feature: { base: '6', md: '8' },
	closing: { base: '3', md: '4' },
};

// The tone → surface map is a `cva` recipe, not a lookup record:
// Panda resolves recipe variants statically, while a
// `RECORD[prop]` indirection can emit the class name with no rule
// behind it — the `field.*` tones had no generated background until
// the map moved here (Issue #1110).
const sectionRecipe = cva({
	variants: {
		tone: {
			ground: {},
			sunken: { backgroundColor: 'bg.subtle' },
			raised: { backgroundColor: 'bg.surface' },
			inverse: { backgroundColor: 'bg.inverse' },
			'field.design': { backgroundColor: 'accent.field.design' },
			'field.code': { backgroundColor: 'accent.field.code' },
			'field.writing': { backgroundColor: 'accent.field.writing' },
			'field.tool': { backgroundColor: 'bg.subtle' },
		},
	},
	defaultVariants: { tone: 'ground' },
});

export function PageSection({
	tone = 'ground',
	rhythm = 'body',
	labelledBy,
	label,
	name,
	id,
	separator = false,
	testId,
	// Issue #1562 — the default content measure follows Home: the 800px
	// reading column (`src/routes/index.tsx:1331-1333`), not the 1024px
	// page canvas. `wide` is the explicit opt-in for utility surfaces.
	containerVariant = 'default',
	className,
	children,
}: PageSectionProps) {
	// The section element is Home's full-bleed band: it always spans
	// the viewport (Home's `gridColumn: '1 / -1'`,
	// `src/routes/index.tsx:1334`) — the tone plate and the separator
	// belong to the section, not to the content column. Only the inner
	// Container is width-capped, so the content stays on the measure
	// the section chose (Home's band re-applies the 800px measure
	// inside the full-bleed span — `src/routes/index.tsx:439`).
	const content = <Container variant={containerVariant}>{children}</Container>;
	return (
		<section
			id={id}
			aria-labelledby={labelledBy}
			aria-label={labelledBy === undefined ? label : undefined}
			data-testid={testId}
			data-tone={tone}
			data-rhythm={rhythm}
			data-section={name}
			className={cx(
				css({
					paddingBlock: RHYTHM_PADDING[rhythm],
					// The opt-in hairline is Home's only full-width rule: the
					// footer band's `borderTopWidth: '1px'` +
					// `borderColor: 'border.subtle'`
					// (`src/routes/index.tsx:735-738`). Home separates
					// sections by whitespace alone — never render it by
					// default.
					borderTop: separator ? '1px solid' : undefined,
					borderTopColor: separator ? 'border.subtle' : undefined,
				}),
				sectionRecipe({ tone }),
				className,
			)}
		>
			{/* The rebinding wraps the CONTENT, never the section element
			    itself: several rebinds retarget the very vars the tone's
			    own `backgroundColor` reads (`bg.inverse` → ink-inverse),
			    so applying them here painted the plate in its own ink —
			    light-on-light (Issue #1110). The tone context lets `Panel`
			    refuse pairings the contract forbids (layout-system.md §4.3). */}
			<SectionToneContext.Provider value={tone}>
				{tone === 'ground' ? content : <div style={toneRebinds(tone)}>{content}</div>}
			</SectionToneContext.Provider>
		</section>
	);
}
