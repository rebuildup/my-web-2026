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
 * internally (Issue #1517, DS-1) on the `wide` variant — the section
 * canvas stays the canonical 1024 px page measure; the narrower 800 px
 * reading measure is Container's `default` variant and is chosen
 * explicitly by reading-focused surfaces via `containerVariant`
 * (Issue #1522): a page picks the width by meaning, never by setting
 * its own max-width.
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
	 * (Issue #1522). The default stays `wide` — the 1024 px page
	 * canvas every existing section renders. A reading-focused page
	 * passes `default` (the 800 px reading measure) instead of
	 * hand-picking a width; the tone plate and the separator stay
	 * full-bleed regardless, because they belong to the section, not
	 * to the content column.
	 */
	containerVariant?: ContainerVariant;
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
	containerVariant = 'wide',
	className,
	children,
}: PageSectionProps) {
	// `wide` keeps every existing section on the 1024 px page canvas
	// the primitive has always rendered (Issue #1517 compatibility):
	// the Container default is the 800 px reading measure.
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
