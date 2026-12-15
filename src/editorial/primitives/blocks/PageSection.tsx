import type { ReactNode } from 'react';
import { css, cva, cx } from '../../../../styled-system/css';
import type { HeroVariant } from '../../hero/vocabulary.ts';
import { Container } from '../layout/Container.tsx';
import { type SectionTone, SectionToneContext, toneRebinds } from '../type/tone-styles.ts';

/**
 * PageSection — the only owner of section-level surface decisions
 * (ADR-0022 C-1/C-3, layout-system.md §3–§4).
 *
 * Owns: the `<section>` element, `aria-labelledby` wiring, the rhythm
 * `paddingBlock`, the `tone` surface (with its ink rebinding), and an
 * optional full-width hairline separator. Renders `Container`
 * internally so content always sits on the canonical 1024 px measure.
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
	/**
	 * Hero protagonist variant emitted as `data-hero` (Issue #1338,
	 * ADR-0028). Only meaningful with `rhythm="hero"`: it declares
	 * WHICH protagonist the page's first view carries (`statement`,
	 * `evidence-split`, `media-band`, `data-led`, `poster`,
	 * `field-tone` — see `src/editorial/hero/vocabulary.ts`) so the
	 * composition lint can compare the declaration against the
	 * route's contract entry (CL-14). The hero components under
	 * `src/editorial/hero/` and `PageHero` set it themselves; page
	 * code composing a custom hero passes it directly.
	 */
	hero?: HeroVariant;
	/** `aria-label` for sections with no heading element (mutually exclusive with `labelledBy`). */
	label?: string;
	/** Anchor `id` for in-page links (e.g. `#keyboard-layers`). */
	id?: string;
	/** Full-width hairline above the section (e.g. before a closing band). */
	separator?: boolean;
	/**
	 * `paired` — declares that this section and its neighbour are ONE
	 * composition split across two landmarks for contract reasons
	 * (the shipped case is `/contact`: the route slip and the
	 * pre-write card are a single "find → judge → check" object, but
	 * the e2e contract pins them as separate labelled sections).
	 * The shared beat collapses to a single grid gap so the gaze
	 * order reads as a sequence instead of two pages of air.
	 * `'prev'` trims this section's top beat, `'next'` trims its
	 * bottom beat, `'both'` trims both. Absent = the rhythm's own
	 * beat, unchanged.
	 */
	paired?: 'prev' | 'next' | 'both';
	/** `data-testid` hook for browser/integration selectors. */
	testId?: string;
	className?: string;
	children?: ReactNode;
}

const RHYTHM_PADDING: Record<SectionRhythm, { base: string; lg: string }> = {
	hero: { base: '16', lg: '32' },
	body: { base: '16', lg: '24' },
	// ADR-0023 §3: `feature` is the deliberate rhythm change — a larger
	// beat for a section whose role earns it. Consecutive `feature`
	// sections are a review finding (layout-system.md §3).
	feature: { base: '24', lg: '32' },
	closing: { base: '16', lg: '24' },
};

/**
 * The collapsed beat a `paired` edge falls back to — one grid gap
 * plus a little air, so paired sections still read as separate
 * landmarks while the object between them stays continuous.
 */
const PAIRED_PADDING = { base: '6', lg: '8' };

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
	hero,
	id,
	separator = false,
	paired,
	testId,
	className,
	children,
}: PageSectionProps) {
	const rhythmPadding = RHYTHM_PADDING[rhythm];
	const content = <Container>{children}</Container>;
	return (
		<section
			id={id}
			aria-labelledby={labelledBy}
			aria-label={labelledBy === undefined ? label : undefined}
			data-testid={testId}
			data-tone={tone}
			data-rhythm={rhythm}
			data-section={name}
			data-hero={hero}
			className={cx(
				css({
					paddingBlockStart:
						paired === 'prev' || paired === 'both' ? PAIRED_PADDING : rhythmPadding,
					paddingBlockEnd: paired === 'next' || paired === 'both' ? PAIRED_PADDING : rhythmPadding,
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
