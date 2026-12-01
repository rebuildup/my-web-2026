import type { ReactNode } from 'react';
import { css, cva, cx } from '../../../styled-system/css';
import type { HeroVariant } from '../hero/vocabulary';
import { Container } from './Container';
import { type SectionTone, SectionToneContext, toneRebinds } from './tone-styles';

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
	/** `data-testid` hook for e2e/integration selectors. */
	testId?: string;
	/**
	 * Padding override for the rhythm beat. Page detail heroes reuse
	 * `rhythm="hero"` semantics but carry media the fold must reach —
	 * the full 16/32 beat pushed case media below the first viewport,
	 * so these pages pass a tighter beat explicitly rather than
	 * fighting the generated cascade order with a `className`.
	 */
	paddingBlock?: { base: string; lg: string };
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
			ground: {
				// Proposal B — ledger paper: fine horizontal ruling on the
				// ground tone, the field sheet's graph grid.
				backgroundImage:
					'repeating-linear-gradient(to bottom, transparent 0 31px, var(--colors-border-subtle) 31px 32px)',
			},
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
	testId,
	paddingBlock,
	className,
	children,
}: PageSectionProps) {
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
					paddingBlock: paddingBlock ?? RHYTHM_PADDING[rhythm],
					// Proposal B — the ledger's sheet edge is a strong rule.
					borderTop: separator ? '2px solid' : undefined,
					borderTopColor: separator ? 'border.strong' : undefined,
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
