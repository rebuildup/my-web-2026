import type { ReactNode } from 'react';
import { css, cx } from '../../../../../styled-system/css';
import { bodySansMd, noteSansSm } from '../../type/shared-styles.ts';

/**
 * Section title — Issue #1618 Home-basis size contract.
 *
 * A section heading is `lg` (18px) at every viewport, weight 700, the
 * heading family, `1.4` leading and NO negative tracking. Size is no
 * longer how an `h2` is told apart from the page: the identification
 * comes from weight, spacing and the cluster around it, and a section
 * stays clearly BELOW the page `h1` (24px) instead of matching the
 * Home hero scale (`sizeTitle`, `{ base: 'xl', lg: '2xl' }`) the
 * pre-#1618 face rode. A major section that genuinely needs `xl`
 * (24px) is an explicit per-page exception, not this shared face.
 *
 * `text-wrap: balance` is kept: multi-line titles (JP title + ` / EN`)
 * still settle at phrase boundaries instead of stranding a
 * two-character tail. `word-break` itself is inherited from the
 * site-wide base rule in `src/styles.css`.
 */
const sectionTitleClassName = css({
	fontSize: 'lg',
	fontFamily: 'heading',
	fontWeight: '700',
	lineHeight: '1.4',
	textWrap: 'balance',
	color: 'text.default',
	margin: '0',
});

/**
 * Section description — the Home sub-line voice (Issue #1563).
 *
 * Home sets its title's supporting line in the default ink at `md` /
 * `1.6` (`bodySansMd`, `src/routes/index.tsx:584-585「Web制作 / 映像制作
 * / ツール制作」), one `2` step below the title. The muted colour moves
 * to the eyebrow, which is the cluster's muted tier on Home
 * (`noteSansSm`, `src/routes/index.tsx:580-582「高専4年」) — so the
 * hierarchy is note (muted sm) → title (700 xl/2xl) → lead-in (md
 * default ink), the same three voices the Home hero composes.
 */
const sectionDescriptionClassName = css(bodySansMd, {
	// The sub-line rides the default ink, one `2` step below the title
	// (`src/routes/index.tsx:584-585`). The colour must be declared,
	// not inherited: under `tone="inverse"` the tone rebind retargets
	// `text.*` vars to the inverse ink, and an undeclared colour falls
	// back to the UA default — dark-on-dark (axe color-contrast,
	// composer.stories.tsx#AllReachable / #Degraded).
	color: 'text.default',
	textWrap: 'pretty',
});

/**
 * `<h2>` contents.
 *
 * A bilingual title renders as two blocks, so the JA title and its EN
 * rendering never share a line and the separator cannot be stranded at
 * the end of one (Issue #792). Two block spans plus the space between
 * them name the heading "できごと What's here" to assistive technology,
 * the same two-language reading the single string carried.
 *
 * A single-language title renders as the bare string — the pre-#792
 * markup, unchanged.
 */
function SectionTitle({ title, titleEn }: { title: string; titleEn?: string }) {
	if (!titleEn) return <>{title}</>;
	return (
		<>
			<span className={css({ display: 'block' })}>{title}</span>{' '}
			<span lang="en" className={css({ display: 'block' })}>
				{titleEn}
			</span>
		</>
	);
}

export interface SectionHeadingProps {
	/**
	 * Short label above the title, in the Home note voice: sans `sm`
	 * in `text.muted`, normal case — Home's auxiliary labels are
	 * plain muted notes (`src/routes/index.tsx:580-582「高専4年」), and
	 * the page declares no `textTransform` / `letterSpacing` at all.
	 * The label reads as a section identifier rather than a heading;
	 * keep it to a single word or two — never a sentence.
	 * `ReactNode` since Issue #1298 so a caller can lead the label
	 * with a glyph (e.g. a group's Material Symbol on `/links`);
	 * strings render unchanged. (Issue #1563: the previous all-caps
	 * tracked `600` face was the old text-led standard.)
	 */
	eyebrow?: ReactNode;
	title: string;
	/**
	 * Optional English half of a bilingual section title (Issue #792).
	 *
	 * When the JA and EN titles are concatenated into one string
	 * (`'できごと / What's here'`), the line breaker treats the slash as
	 * ordinary punctuation: at 320px, and in the `spread` variant's
	 * 4/12 column at 1440px, the heading broke as `できごと /` +
	 * `What's here`, leaving the separator stranded at the end of the
	 * first line. The two halves are a JA title and its EN rendering —
	 * one thought, two languages — so they are rendered as two blocks
	 * and never share a line.
	 *
	 * Omit it for a single-language title; the rendered markup is then
	 * byte-identical to the pre-#792 output.
	 */
	titleEn?: string;
	/**
	 * Optional description rendered as the section's lead-in line
	 * below the title — the Home sub-line voice (`bodySansMd`: md /
	 * 1.6 in the default ink, one `2` step below the title,
	 * `src/routes/index.tsx:584-585`). The muted tier of the cluster
	 * is the eyebrow, not this line. Rendered as plain text; pass
	 * JSX only when the content genuinely needs formatting.
	 */
	description?: ReactNode;
	/**
	 * Optional id. When provided, the rendered `<h2>` uses it and
	 * sections that wrap themselves in `<section aria-labelledby>`
	 * can reference the heading programmatically. Fragment navigation
	 * can focus the destination without adding a stop to the tab order.
	 */
	id?: string;
	/**
	 * Two layouts:
	 *
	 * - `default` (default value): single-column stack —
	 *   eyebrow → title → description. Used when the section has
	 *   no children slot (no list / grid / table of its own).
	 * - `spread`: editorial 2-column layout used by the body
	 *   sections. The left column carries the heading cluster
	 *   (eyebrow → h2 → description) on the 4/12 grid column; the
	 *   right column carries a `children` slot on the 8/12 grid
	 *   column. Below `lg` the columns stack with the heading on
	 *   top.
	 *
	 * The split is part of the 12-column grid system documented in
	 * `docs/visual/home-design-brief.md` (historical design input, Issue #843). Spread sections reserve one column for
	 * the heading cluster so the heading sits on its own visual
	 * axis; the right column carries the section body.
	 */
	variant?: 'default' | 'spread';
	/**
	 * Optional content rendered in the right column of a `spread`
	 * variant. Ignored by the `default` variant.
	 */
	children?: ReactNode;
}

/**
 * SectionHeading — `<h2>` + optional eyebrow + optional description.
 *
 * Issue #1563 — the heading cluster's typographic hierarchy, spacing
 * and auxiliary-label expression follow the Home standard
 * (`src/routes/index.tsx`); Issue #1618 sizes the title itself to the
 * Home-basis section face (`lg` / 18px, 700, no tracking — below the
 * page `h1`'s 24px), the eyebrow is the Home muted note
 * (`noteSansSm`), the description is the Home sub-line (`bodySansMd`,
 * one `2` step below the title), and the cluster's gaps are Home's
 * `2` / section-rhythm `6`–`8` steps. The public API
 * (props / variants) is unchanged — only the rendered faces moved.
 *
 * The `default` variant keeps one eyebrow / one title / one
 * description per section, sharing the same vertical spacing. The
 * `spread` variant promotes the heading to the section's visual
 * anchor in a narrow left column (4/12) and lets the caller drop its
 * own list / grid / table into the right column (8/12) via
 * `children`.
 *
 * When a section needs no eyebrow or no description, simply omit the
 * prop — do not render an empty wrapper.
 */
export function SectionHeading({
	eyebrow,
	title,
	titleEn,
	description,
	id,
	variant = 'default',
	children,
}: SectionHeadingProps) {
	if (variant === 'spread') {
		return (
			<div
				className={css({
					display: 'grid',
					gridTemplateColumns: { base: '1fr', lg: 'minmax(0, 4fr) minmax(0, 8fr)' },
					columnGap: { base: '0', lg: '10' },
					// Home's stacked gap is the main rowGap's base step
					// (`src/routes/index.tsx:1335 rowGap: { base: '6', md: '8' }`),
					// not the `10` peer-item beat.
					rowGap: { base: '6', lg: '0' },
					marginBlockEnd: '0',
				})}
			>
				<header
					className={css({
						display: 'flex',
						flexDirection: 'column',
					})}
				>
					{eyebrow ? <span className={css(noteSansSm)}>{eyebrow}</span> : null}
					<h2
						id={id}
						tabIndex={id ? -1 : undefined}
						className={cx(sectionTitleClassName, css({ marginBlockStart: eyebrow ? '2' : '0' }))}
					>
						<SectionTitle title={title} titleEn={titleEn} />
					</h2>
					{description ? (
						<p className={cx(sectionDescriptionClassName, css({ marginBlockStart: '2' }))}>
							{description}
						</p>
					) : null}
				</header>
				<div
					className={css({
						display: 'flex',
						flexDirection: 'column',
						minWidth: '0',
					})}
				>
					{children}
				</div>
			</div>
		);
	}

	return (
		<header
			className={css({
				display: 'flex',
				flexDirection: 'column',
				// The gap to the content below is Home's section rhythm,
				// not the `10` peer-item beat: Home separates its sections
				// with the main grid's `rowGap: { base: '6', md: '8' }`
				// (`src/routes/index.tsx:1335`) and draws no rule between
				// them — the only hairline on the page is the footer's
				// `borderTop` (`src/routes/index.tsx:737`). Section-level
				// bands and separators stay `PageSection`'s decision (C-1);
				// this margin only closes the heading cluster.
				marginBlockEnd: { base: '6', md: '8' },
			})}
		>
			{eyebrow ? <span className={css(noteSansSm)}>{eyebrow}</span> : null}
			<h2
				id={id}
				tabIndex={id ? -1 : undefined}
				className={cx(sectionTitleClassName, css({ marginBlockStart: eyebrow ? '2' : '0' }))}
			>
				<SectionTitle title={title} titleEn={titleEn} />
			</h2>
			{description ? (
				<p
					className={cx(
						sectionDescriptionClassName,
						css({ marginBlockStart: '2', maxWidth: '640px' }),
					)}
				>
					{description}
				</p>
			) : null}
		</header>
	);
}
