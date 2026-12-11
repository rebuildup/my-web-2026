import type { ReactNode } from 'react';
import { css, cx } from '../../../styled-system/css';
import { ledeSansLg, pageTitleFlush } from '../primitives/type/shared-styles.ts';

/**
 * HeroCopy — the shared COPY grammar every hero variant renders
 * (Issue #1338, ADR-0028).
 *
 * The vocabulary splits hero composition into two axes that used to
 * be fused inside `PageHero`: the copy block (eyebrow → h1 → lede →
 * children) is IDENTICAL across variants, and only its placement on
 * the 12-track grid differs. Keeping the copy grammar in one module
 * is what lets `statement`, `evidence-split`, `media-band`,
 * `data-led`, `poster` and `field-tone` share reading order and type
 * voice while their compositions diverge — the substrate stays
 * consistent, the protagonist changes.
 *
 * `HeroTitle` is exported separately for `poster`, whose title is a
 * full-width typographic field while its lede drops to a lower rail.
 */

const eyebrowClassName = css({
	margin: '0',
	fontFamily: 'mono',
	fontSize: 'sm',
	letterSpacing: '0.04em',
	// Vision-review fix (Issue #1266 v2 round 2): the entry stamp
	// ("FIELD LOG — CH.00 · /…") read as a smudge on the dark paper;
	// secondary ink keeps the quiet stamp legible in both schemes.
	color: 'mono.ink.secondary',
});

/**
 * The title is the page's DISPLAY size (`pageTitleFlush`), the same
 * one the pages used before the primitive — the vocabulary changes
 * the composition, not the type scale.
 */
const titleClassName = css(pageTitleFlush);

/** `titleEn` inside the h1: the EN half is part of the TITLE (see PageHero). */
const titleEnSubheadClassName = css({
	display: 'block',
	marginBlockStart: '2',
	fontFamily: 'heading',
	fontSize: '2xl',
	fontWeight: '700',
	letterSpacing: '-0.02em',
	lineHeight: '1.2',
	color: 'text.default',
});

/**
 * `titleEn` at display tier — the `poster` variant's second
 * language line. Same size voice as the h1 itself so the bilingual
 * pair reads as one typographic image, not title + subtitle.
 */
const titleEnDisplayClassName = css({
	display: 'block',
	marginBlockStart: '2',
	fontFamily: 'heading',
	fontSize: { base: '3xl', lg: '4xl' },
	fontWeight: '700',
	letterSpacing: '-0.03em',
	lineHeight: { base: '1.15', lg: '1.05' },
	color: 'text.default',
});

export interface HeroTitleProps {
	/** The `id` of the `<h1>`; the section wires `aria-labelledby` to it. */
	readonly labelledBy: string;
	/** The small mono line above the title (the page's path, usually). */
	readonly eyebrow?: ReactNode;
	/** The `<h1>` content. */
	readonly title: ReactNode;
	/** An optional second title line (the English half). */
	readonly titleEn?: ReactNode;
	/**
	 * `titleEn` scale. `subhead` (default) renders the EN half as a
	 * supporting line under the title — the statement grammar.
	 * `display` renders it at the same display tier as the title —
	 * the poster grammar, where typography IS the protagonist.
	 */
	readonly titleEnTier?: 'subhead' | 'display';
}

export function HeroTitle({
	labelledBy,
	eyebrow,
	title,
	titleEn,
	titleEnTier = 'subhead',
}: HeroTitleProps) {
	return (
		<>
			{eyebrow ? <p className={eyebrowClassName}>{eyebrow}</p> : null}
			<h1
				id={labelledBy}
				className={cx(titleClassName, css({ marginBlockStart: eyebrow ? '4' : '0' }))}
			>
				{title}
				{titleEn ? (
					// The English half is part of the TITLE, not a
					// paragraph after it: a screen reader must hear
					// the whole name when it reaches the `<h1>`, and a
					// block span keeps the two languages on their own
					// lines (the slash-break Issue #792 fixed for
					// SectionHeading applies here too).
					<span
						className={
							titleEnTier === 'display' ? titleEnDisplayClassName : titleEnSubheadClassName
						}
					>
						{titleEn}
					</span>
				) : null}
			</h1>
		</>
	);
}

/** The lede paragraph style shared by `HeroCopy` and copy-rail variants. */
const heroLedeClassName = css({
	...ledeSansLg,
	marginBlockStart: '4',
	textWrap: 'pretty',
});

const slotLabelClassName = css({
	margin: '0',
	fontFamily: 'mono',
	fontSize: 'xs',
	letterSpacing: '0.08em',
	textTransform: 'uppercase',
	color: 'text.muted',
});

/**
 * The small mono label above a protagonist slot (media caption,
 * data-ledger name, field note) — the same voice `PageHero`'s
 * `asideLabel` established, shared so every variant names its
 * protagonist identically.
 */
export function HeroSlotLabel({ children }: { readonly children: ReactNode }) {
	return <p className={slotLabelClassName}>{children}</p>;
}

export interface HeroCopyProps extends HeroTitleProps {
	/** The lead paragraph under the title. */
	readonly description?: ReactNode;
	/** Extra content under the title block (chips, a status line). */
	readonly children?: ReactNode;
}

/**
 * eyebrow → h1 → lede → children, in that order, on one measure.
 * This is the copy half of EVERY variant; where it sits on the grid
 * is the variant's decision.
 */
export function HeroCopy({
	labelledBy,
	eyebrow,
	title,
	titleEn,
	titleEnTier,
	description,
	children,
}: HeroCopyProps) {
	return (
		<>
			<HeroTitle
				labelledBy={labelledBy}
				eyebrow={eyebrow}
				title={title}
				titleEn={titleEn}
				titleEnTier={titleEnTier}
			/>
			{description ? (
				<p className={cx(heroLedeClassName, css({ marginBlockStart: titleEn ? '4' : '6' }))}>
					{description}
				</p>
			) : null}
			{children}
		</>
	);
}
