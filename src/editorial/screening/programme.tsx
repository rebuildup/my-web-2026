import type { ReactNode } from 'react';
import { css, cva, cx } from '../../../styled-system/css';
import { focusRing } from '../primitives/type/shared-styles.ts';
import { FilmPerforation, TimecodeChip } from './film';

/**
 * screening/programme — the Screening Room proposal's page-body
 * composition devices (Issue #1266, proposal J, design-expansion
 * round).
 *
 * `film.tsx` / `chrome.tsx` own the vocabulary atoms (perforations,
 * frames, timecode, scene bands, the marquee). This module owns the
 * COMPOSITIONS those atoms assemble into when a page is designed
 * from its purpose rather than decorated after the fact:
 *
 *   - `PerforationRails` / `FilmFramePlate` — the film-strip and
 *     gate-plate wrappers a body block can sit inside;
 *   - `CueTag` — the projectionist's cue marker that names a
 *     section's place in the programme;
 *   - `MarqueeWord` — the oversized display word a hero lets the
 *     page's own subject set behind the copy;
 *   - `CreditLine` — the end-credits row a directory / credits
 *     surface lists its entries as;
 *   - `SignalBars` — the booth level-meter strip a spec surface
 *     uses to show a measured value graphically;
 *   - `LeaderCountdown` — the film-leader "picture start" mark a
 *     page opens or closes a reel with;
 *   - `ArchivalStamp` — the rotated accession stamp an archive
 *     print carries.
 *
 * Every device is display-only and `aria-hidden` where it repeats
 * meaning the surrounding text already carries; none of them owns
 * obligation data — callers pass the narrow shapes they have.
 */

/**
 * PerforationRails — top and bottom sprocket strips around an
 * arbitrary body block, so a list, a plate or a media window reads
 * as a strip of film without inheriting `FilmFrame`'s fixed image
 * contract. The rail colour is `currentColor`, so the same wrapper
 * works on ground, sunken, raised and inverse tones.
 */
export function PerforationRails({
	children,
	className,
}: {
	children: ReactNode;
	className?: string;
}) {
	const rail = css({
		display: 'block',
		width: '100%',
		height: '10px',
		color: 'text.muted',
		opacity: '0.55',
	});
	return (
		<div className={cx(css({ display: 'flex', flexDirection: 'column' }), className)}>
			<FilmPerforation className={rail} />
			{children}
			<FilmPerforation className={rail} />
		</div>
	);
}

export interface FilmFramePlateProps {
	children: ReactNode;
	/**
	 * When set, a timecode chip is pinned to the plate's upper-right
	 * corner on the same fixed dark plate `FilmFrame` uses — the
	 * chip decorates the block, so it stays `aria-hidden`.
	 */
	timecodeSeed?: number;
	className?: string;
}

/**
 * FilmFramePlate — the "gate" a body block is projected through:
 * a hairline plate (surface fill, subtle border, small radius) with
 * an optional timecode chip. Unlike `FilmFrame` it carries no image
 * of its own — the caller's content (a roster, a spec table, a
 * listing) is the picture.
 */
export function FilmFramePlate({ children, timecodeSeed, className }: FilmFramePlateProps) {
	return (
		<div
			className={cx(
				css({
					position: 'relative',
					borderWidth: '1px',
					borderStyle: 'solid',
					borderColor: 'border.subtle',
					borderRadius: 'sm',
					backgroundColor: 'bg.surface',
				}),
				className,
			)}
		>
			{children}
			{timecodeSeed !== undefined ? (
				<TimecodeChip
					seed={timecodeSeed}
					className={css({
						position: 'absolute',
						insetBlockStart: '2',
						insetInlineEnd: '2',
						padding: '1',
						backgroundColor: 'rgba(10, 10, 12, 0.72)',
						// The scrim is constant dark in both appearances,
						// so the chip needs a fixed light ink — `inherit`
						// would take the light-surface dark text and
						// measure ~2.75:1 (axe color-contrast). `neutral.0`
						// is the same plate ink `FilmFrame` pins on its
						// image window; a scheme-flipping semantic token
						// would be wrong here.
						color: 'neutral.0',
						opacity: '0.9',
						borderRadius: 'sm',
					})}
				/>
			) : null}
		</div>
	);
}

export interface CueTagProps {
	/** The cue ordinal — rendered `CUE 03`. */
	index: number;
	/** Optional programme label after the ordinal (`— REEL 2`). */
	label?: string;
	/** Optional deterministic timecode seed for the right-hand chip. */
	timecodeSeed?: number;
	/** Surface polarity — `'dark'` pins high-contrast lavender ink on dark cinema plates. */
	surface?: 'default' | 'dark';
	className?: string;
}

/**
 * CueTag — the projectionist's cue marker: a quiet mono strip that
 * names where the following block sits in the programme. It is real
 * text (the ordinal and label are information a reader can use to
 * navigate), so it is NOT `aria-hidden`; only the timecode chip is.
 */
export function CueTag({
	index,
	label,
	timecodeSeed,
	surface = 'default',
	className,
}: CueTagProps) {
	return (
		<div
			className={cx(
				css({
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'space-between',
					gap: '4',
					fontFamily: 'mono',
					fontSize: 'xs',
					fontWeight: '500',
					letterSpacing: '0.14em',
					textTransform: 'uppercase',
					color: surface === 'dark' ? '#c5b6ff' : 'text.muted',
				}),
				className,
			)}
		>
			<span>
				CUE {String(index).padStart(2, '0')}
				{label ? ` — ${label}` : ''}
			</span>
			{timecodeSeed !== undefined ? <TimecodeChip seed={timecodeSeed} /> : null}
		</div>
	);
}

/**
 * MarqueeWord — the oversized display word a hero lets the page's
 * own subject set behind the copy ("NOW SHOWING", "PREVIEW ROOM",
 * "END CREDITS"). Always `aria-hidden`: it is atmosphere, not
 * content — the page's real heading and lead carry the meaning.
 * The ink is `text.default` at low opacity so it survives both
 * appearances without introducing a hue.
 *
 * The word is rendered through `::before` generated content
 * (`content: attr(data-word)`), not a DOM text node: at 7% ink the
 * mark is pure decoration — WCAG 1.4.3 exempts incidental text from
 * the contrast floor, and no opacity that still reads as a ghost
 * word could ever meet 3:1 as measurable text. Keeping it out of
 * the DOM text also keeps the axe `color-contrast` audit honest
 * about what is actually readable (the rule only measures DOM
 * text). Typography is unchanged: the pseudo-element inherits the
 * span's font, size, tracking and transform.
 */
const marqueeWordRecipe = cva({
	base: {
		display: 'block',
		fontFamily: 'heading',
		fontWeight: '800',
		lineHeight: '0.95',
		letterSpacing: '-0.03em',
		textTransform: 'uppercase',
		color: 'text.default',
		userSelect: 'none',
		pointerEvents: 'none',
		'&::before': { content: 'attr(data-word)' },
	},
	variants: {
		subdued: {
			true: { fontSize: 'clamp(2rem, 7vw, 6rem)', opacity: '0.05' },
			false: { fontSize: 'clamp(3rem, 12vw, 11rem)', opacity: '0.07' },
		},
	},
	defaultVariants: { subdued: false },
});

export function MarqueeWord({
	children,
	subdued = false,
	className,
}: {
	children: string;
	/**
	 * `subdued` steps the ghost word down (Issue #1266 round-3,
	 * g03): the `/links` FIN card used to compete with the link
	 * rows it closes, so the quiet variant halves the display size
	 * and drops the ink further — same vocabulary, less weight.
	 */
	subdued?: boolean;
	className?: string;
}) {
	return (
		<span
			aria-hidden="true"
			data-word={children}
			className={cx(marqueeWordRecipe({ subdued }), className)}
		/>
	);
}

export interface CreditLineProps {
	/** The credited name / entry title — real text. */
	title: ReactNode;
	/** The right-hand role / host / address — real text, mono. */
	meta?: ReactNode;
	/** When set, the whole line is one link. */
	href?: string;
	/** External links open safely in a new tab. */
	external?: boolean;
	className?: string;
}

/**
 * CreditLine — the end-credits row: the entry's name on the left,
 * a dotted leader, and its role / host on the right in mono. The
 * leader is a flex spacer with a dotted bottom border, so the row
 * reads as a credits crawl at any width and wraps to two lines on
 * narrow viewports without losing the association.
 */
export function CreditLine({ title, meta, href, external, className }: CreditLineProps) {
	const rowClass = css({
		display: 'flex',
		flexWrap: 'wrap',
		alignItems: 'baseline',
		gap: '2',
		width: '100%',
		fontFamily: 'sans',
		fontSize: 'md',
		lineHeight: '1.5',
		color: 'text.default',
		textDecoration: 'none',
	});
	const titleClass = css({
		fontWeight: '600',
		minWidth: '0',
	});
	const leaderClass = css({
		flex: '1 1 2rem',
		minWidth: '1rem',
		borderBottomWidth: '1px',
		borderBottomStyle: 'dotted',
		borderBottomColor: 'border.strong',
		transform: 'translateY(-0.25em)',
	});
	const metaClass = css({
		fontFamily: 'mono',
		fontSize: 'xs',
		letterSpacing: '0.04em',
		color: 'text.muted',
		textAlign: 'right',
	});
	const body = (
		<>
			<span className={titleClass}>{title}</span>
			{meta ? <span aria-hidden="true" className={leaderClass} /> : null}
			{meta ? <span className={metaClass}>{meta}</span> : null}
		</>
	);
	if (href) {
		return (
			<a
				href={href}
				{...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
				className={cx(
					rowClass,
					css({
						_hover: { color: 'text.accent' },
						_focusVisible: focusRing,
					}),
					className,
				)}
			>
				{body}
			</a>
		);
	}
	return <div className={cx(rowClass, className)}>{body}</div>;
}

/**
 * SignalBars — the booth level-meter: a row of thin bars whose
 * heights are the caller's measured values (0–1), drawn in
 * `currentColor` so it inherits whatever ink the plate carries.
 * Always `aria-hidden` — the values it decorates are real text
 * elsewhere on the surface.
 */
export function SignalBars({
	levels,
	className,
}: {
	levels: readonly number[];
	className?: string;
}) {
	return (
		<div
			aria-hidden="true"
			className={cx(
				css({ display: 'flex', alignItems: 'flex-end', gap: '1', height: '8' }),
				className,
			)}
		>
			{levels.map((level, index) => (
				<span
					// biome-ignore lint/suspicious/noArrayIndexKey: decorative bars have no identity beyond position
					key={index}
					className={css({ width: '3px', backgroundColor: 'currentColor', opacity: '0.8' })}
					style={{ height: `${Math.max(8, Math.round(level * 100))}%` }}
				/>
			))}
		</div>
	);
}

/**
 * LeaderCountdown — the film-leader mark: the countdown a reel
 * opens with, printed as a quiet mono strip ("3 · 2 · 1 — PICTURE
 * START") with an optional timecode. Purely atmospheric, so the
 * whole strip is `aria-hidden`.
 */
export function LeaderCountdown({
	seed,
	surface = 'default',
	className,
}: {
	seed?: number;
	surface?: 'default' | 'dark';
	className?: string;
}) {
	return (
		<div
			aria-hidden="true"
			className={cx(
				css({
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'space-between',
					gap: '4',
					fontFamily: 'mono',
					fontSize: 'xs',
					letterSpacing: '0.18em',
					textTransform: 'uppercase',
					color: surface === 'dark' ? '#c4bad8' : 'text.muted',
				}),
				className,
			)}
		>
			<span>3 · 2 · 1 — Picture start</span>
			{seed !== undefined ? <TimecodeChip seed={seed} /> : null}
		</div>
	);
}

/**
 * ArchivalStamp — the rotated accession stamp an archive print
 * carries ("ARCHIVAL PRINT", "SPECIAL ENGAGEMENT"). Unlike the
 * purely decorative devices above this is real, readable text — a
 * small bordered mark in the warning ink, tilted like a stamped
 * seal. Callers choose the wording; the component owns only the
 * stamp's shape.
 */
export function ArchivalStamp({
	children,
	className,
}: { children: ReactNode; className?: string }) {
	return (
		<span
			className={cx(
				css({
					display: 'inline-block',
					fontFamily: 'mono',
					fontSize: 'xs',
					fontWeight: '600',
					letterSpacing: '0.2em',
					textTransform: 'uppercase',
					color: { base: 'warning.800', _dark: 'warning.300' },
					borderWidth: '2px',
					borderStyle: 'solid',
					borderColor: 'currentColor',
					paddingBlock: '1',
					paddingInline: '3',
					transform: 'rotate(-4deg)',
				}),
				className,
			)}
		>
			{children}
		</span>
	);
}
