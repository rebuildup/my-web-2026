import { css } from '../../../../styled-system/css';

/**
 * Shared style objects for literals that were previously duplicated
 * across three or more feature files (ADR-0022 C-7, Issue #1109).
 *
 * Each export is the SINGLE definition of a repeated css() style
 * object, wrapped in `css.raw()` because Panda's static extractor
 * cannot follow imported objects (Issue #1512). Consumers reference
 * it inside css()/cva() (e.g. `css(noteMonoSm)` or
 * `_focusVisible: focusRing`) instead of re-declaring the literal,
 * so a style change lands everywhere at once.
 */

export const noteMonoSm = css.raw({
	fontFamily: 'mono',
	fontSize: 'sm',
	color: 'text.muted',
});

/**
 * Page-title face — Issue #1618. A normal page's identifying `h1`
 * sits at the Home basis: `xl` (24px) on every viewport, weight 700,
 * the heading family, `1.3` leading and NO negative tracking (the
 * `40px base / 64px PC` display face and its `-0.03em` tracking were
 * the pre-#1618 pseudo-hero treatment). The `32px` (2xl) PC step is
 * reserved for a hero with the same compositional necessity as the
 * Home hero — which keeps its own `sizeTitle` scale.
 *
 * The shared face is factored once so `pageTitle` / `pageTitleFlush`
 * cannot drift: they are the same type face with different framing.
 */
const pageTitleType = {
	fontFamily: 'heading',
	fontSize: 'xl',
	fontWeight: '700',
	lineHeight: '1.3',
	color: 'text.default',
} as const;

export const pageTitle = css.raw({
	margin: '0',
	marginBlockStart: '2',
	...pageTitleType,
});

export const sizeTitle = css.raw({
	fontSize: { base: 'xl', lg: '2xl' },
});

/**
 * The page-entry `h1` face on the Home basis (Issue #1558).
 *
 * Every rebuilt page entry (`/about` #1555, `/tools` #1560,
 * `/contact` #1558) settled on the same six properties around
 * `sizeTitle`: the heading family, `700`, `1.25` leading, the default
 * ink, a zero margin, and `text-wrap: balance` so a Japanese title
 * settles at a phrase boundary instead of stranding a two-character
 * tail. Three copies of that literal is a missing primitive — the
 * UI-contract C-7 rule says so, and the copies drift apart the moment
 * one page is refined.
 *
 * The framing (`PageSection` rhythm / measure / cluster) stays the
 * caller's: this owns the face, not the entry.
 */
export const pageTitleHero = css.raw({
	margin: '0',
	fontFamily: 'heading',
	fontWeight: '700',
	lineHeight: '1.25',
	color: 'text.default',
	textWrap: 'balance',
	...sizeTitle,
});

export const eyebrowMonoXs = css.raw({
	fontFamily: 'mono',
	fontSize: 'xs',
	letterSpacing: '0.04em',
	textTransform: 'uppercase',
	color: 'text.muted',
});

export const eyebrowMonoXsLoose = css.raw({
	fontFamily: 'mono',
	fontSize: 'xs',
	letterSpacing: '0.06em',
	textTransform: 'uppercase',
	color: 'text.muted',
});

export const bodySansMd = css.raw({
	margin: '0',
	fontFamily: 'sans',
	fontSize: 'md',
	lineHeight: '1.6',
});

/**
 * The page-entry lede: `bodySansMd` with `text-wrap: pretty`.
 *
 * Three entries (`/tools` #1560, `/contact` #1558, `/design-system`
 * #1321) wrote the same `css(bodySansMd, { margin: '0', textWrap:
 * 'pretty' })` pair, and the UI-contract C-7 rule reported it as a
 * missing primitive. `pretty` is what keeps a Japanese lede from
 * stranding a short final line under the hero.
 */
export const bodySansMdPretty = css.raw({
	...bodySansMd,
	textWrap: 'pretty',
});

/**
 * The reading column, stated once — for content that sits inside a
 * `wide` page canvas but is prose, not a list.
 *
 * `PageSection`'s own `Container` already centres the measure, so a
 * section that keeps the default variant needs nothing. A page that
 * widens the canvas to 1024 for its list (`/portfolio`, `/tools`,
 * `/contact`, `/design-system`) and then drops a `maxWidth: 'measure'`
 * block inside it left-aligns that block on the canvas edge — 240px
 * becomes 128px at 1280 — which breaks the #1657 key line the rest of
 * the site sits on. `marginInline: auto` puts the block back on the
 * 240 / 320 / 16 column without changing the canvas.
 */
export const readingColumn = css.raw({
	maxWidth: 'measure',
	marginInline: 'auto',
});

export const rowWrapGap3 = css.raw({
	display: 'flex',
	alignItems: 'center',
	gap: '3',
	flexWrap: 'wrap',
});

export const noteSansMd = css.raw({
	margin: '0',
	fontFamily: 'sans',
	fontSize: 'md',
	color: 'text.muted',
	lineHeight: '1.6',
});

export const noteSansSm = css.raw({
	margin: '0',
	fontFamily: 'sans',
	fontSize: 'sm',
	color: 'text.muted',
});

export const rowGap3 = css.raw({
	display: 'flex',
	alignItems: 'center',
	gap: '3',
});

export const spaceSection = { base: '16', lg: '24' } as const;

export const eyebrowMonoSm = css.raw({
	fontFamily: 'mono',
	fontSize: 'sm',
	color: 'text.muted',
	letterSpacing: '0.04em',
	textTransform: 'uppercase',
});

export const ledeSansLg = css.raw({
	margin: '0',
	marginBlockStart: '6',
	fontFamily: 'sans',
	fontSize: 'lg',
	lineHeight: '1.6',
	color: 'text.default',
	maxWidth: '640px',
});

export const vStackGap1 = css.raw({
	display: 'flex',
	flexDirection: 'column',
	gap: '1',
});

export const focusRing = css.raw({
	outline: '2px solid {colors.border.focus}',
	outlineOffset: '2px',
});

export const noteSansSmBody = css.raw({
	margin: '0',
	fontFamily: 'sans',
	fontSize: 'sm',
	lineHeight: '1.6',
	color: 'text.muted',
});

export const vStackGap10 = css.raw({
	display: 'flex',
	flexDirection: 'column',
	gap: '10',
});

export const vStackGap4 = css.raw({
	display: 'flex',
	flexDirection: 'column',
	gap: '4',
});

export const listStackGap3 = css.raw({
	margin: '0',
	padding: '0',
	listStyle: 'none',
	display: 'flex',
	flexDirection: 'column',
	gap: '3',
});

export const vStackGap2 = css.raw({
	display: 'flex',
	flexDirection: 'column',
	gap: '2',
});

export const noteSansMdPlain = css.raw({
	margin: '0',
	fontFamily: 'sans',
	fontSize: 'md',
	color: 'text.muted',
});

export const noteSansXs = css.raw({
	fontFamily: 'sans',
	fontSize: 'xs',
	color: 'text.muted',
});

export const buttonGhost = css.raw({
	fontFamily: 'sans',
	fontSize: 'xs',
	fontWeight: '600',
	color: 'text.muted',
	background: 'transparent',
	border: '1px solid {colors.border.subtle}',
	borderRadius: 'full',
	paddingInline: '3',
	paddingBlock: '1',
	cursor: 'pointer',
	_hover: { color: 'text.default' },
	_disabled: { opacity: '0.5' },
});

export const vStackGap3Plain = css.raw({ display: 'flex', flexDirection: 'column', gap: '3' });

export const noteMonoSmFlush = css.raw({
	margin: '0',
	fontFamily: 'mono',
	fontSize: 'sm',
	color: 'text.muted',
});

export const bodySansMdPlain = css.raw({
	fontFamily: 'sans',
	fontSize: 'md',
	color: 'text.default',
});

export const noteSansSmBare = css.raw({ fontFamily: 'sans', fontSize: 'sm', color: 'text.muted' });

export const buttonAccent = css.raw({
	fontFamily: 'sans',
	fontSize: 'md',
	fontWeight: '600',
	color: 'text.inverse',
	background: 'bg.accent',
	border: 'none',
	borderRadius: '4',
	paddingBlock: '3',
	paddingInline: '6',
	cursor: 'pointer',
	_disabled: { opacity: '0.5' },
});

export const bodySansMdReset = css.raw({
	margin: '0',
	fontFamily: 'sans',
	fontSize: 'md',
	color: 'text.default',
});

export const noteMonoXs = css.raw({
	fontFamily: 'mono',
	fontSize: 'xs',
	color: 'text.muted',
});

export const monoXsPlain = css.raw({
	fontFamily: 'mono',
	fontSize: 'xs',
});

export const emphasisDefault = css.raw({ fontWeight: '600', color: 'text.default' });

export const linkAccent = css.raw({
	color: 'text.accent',
	textDecoration: 'underline',
	textUnderlineOffset: '0.18em',
	textDecorationThickness: '1px',
	_hover: { textDecorationThickness: '2px' },
	_focusVisible: focusRing,
});

export const vStackGap6 = css.raw({
	display: 'flex',
	flexDirection: 'column',
	gap: '6',
});

export const eyebrowMonoXsReset = css.raw({
	margin: '0',
	fontFamily: 'mono',
	fontSize: 'xs',
	letterSpacing: '0.04em',
	textTransform: 'uppercase',
	color: 'text.muted',
});

export const noteSansSmLoose = css.raw({
	margin: '0',
	fontFamily: 'sans',
	fontSize: 'sm',
	lineHeight: '1.7',
	color: 'text.muted',
});

export const bodySansSmLoose = css.raw({
	margin: '0',
	fontFamily: 'sans',
	fontSize: 'sm',
	lineHeight: '1.7',
	color: 'text.default',
});

export const cols1to2 = { base: '1fr', md: 'repeat(2, minmax(0, 1fr))' } as const;

export const noteSansXsBody = css.raw({
	margin: '0',
	fontFamily: 'sans',
	fontSize: 'xs',
	lineHeight: '1.6',
	color: 'text.muted',
});

export const titleHeadingLg = css.raw({
	margin: '0',
	fontFamily: 'heading',
	fontSize: 'lg',
	fontWeight: '700',
	lineHeight: '1.3',
	color: 'text.default',
});

export const tagMonoXsCaps = css.raw({
	fontFamily: 'mono',
	fontSize: 'xs',
	letterSpacing: '0.04em',
	textTransform: 'uppercase',
});

export const labelAction = css.raw({
	display: 'inline-flex',
	alignItems: 'center',
	gap: '2',
	fontFamily: 'sans',
	fontSize: 'sm',
	fontWeight: '600',
	color: 'text.default',
});

export const pageTitleFlush = css.raw({
	margin: '0',
	...pageTitleType,
	maxWidth: '720px',
});

export const vStackGap1Min = css.raw({
	display: 'flex',
	flexDirection: 'column',
	gap: '1',
	minWidth: '0',
});

export const spaceNoneTo6 = { base: '0', md: '6' } as const;

export const inlineIconRow = css.raw({
	display: 'inline-flex',
	alignItems: 'center',
	gap: '2',
});

/**
 * Shared interaction contract for control-shaped surfaces that are not
 * the Button primitive (link chips, frame-travel buttons): one eased
 * transition list and the bare 1px activation press.
 */

// Literal classes are visible to Panda's static extractor at their source.
// The 150ms step is `durations.control` (raw token, Issue #1484) — the
// shared control transition is its single consumer, so the generated CSS
// resolves it to `var(--durations-control)` and the token has no unused
// alias beside the contract.
export const controlMotionClass = css({
	transition:
		'background-color {durations.control} ease, color {durations.control} ease, border-color {durations.control} ease, transform {durations.control} ease, box-shadow {durations.control} ease',
	_active: { transform: 'translateY(1px)' },
});

export const controlFloatClass = css({
	boxShadow: '0 1px 2px rgba(11, 16, 32, 0.05), 0 12px 32px rgba(11, 16, 32, 0.14)',
	_hover: { boxShadow: '0 2px 4px rgba(11, 16, 32, 0.06), 0 20px 48px rgba(11, 16, 32, 0.18)' },
	_active: { boxShadow: '0 1px 2px rgba(11, 16, 32, 0.05), 0 12px 32px rgba(11, 16, 32, 0.14)' },
});

/**
 * Value-position styles cannot ride inside `css.raw()` (the extractor
 * needs the property name next to the value), so the compact gap ships
 * as a spread-able partial object instead: consumers write
 * `...spaceCompactGap`.
 */
export const spaceCompactGap = css.raw({
	gap: { base: '2', md: '6' },
});

/**
 * Card-level elevation for the DS-3 `float` expression
 * (layout-system.md §4.4): the `controlFloat` resting shadow without
 * the hover/active steps — a card lifts off the page ground, it does
 * not respond as a control. The resting shadow must stay
 * byte-identical to `controlFloatClass`'s base value.
 */
export const cardFloatClass = css({
	boxShadow: '0 1px 2px rgba(11, 16, 32, 0.05), 0 12px 32px rgba(11, 16, 32, 0.14)',
});

/**
 * Shared inline recipes (ADR-0022 C-7, Issue #1632): the literals that
 * repeated with one meaning across three or more files.
 */

/** A muted glyph — an arrow or bullet that must not shrink in a flex row. */
export const mutedGlyph = css.raw({ color: 'text.muted', flexShrink: '0' });

/** Inline monospace at the body colour (an identifier, not a note). */
export const monoSmDefault = css.raw({ fontFamily: 'mono', fontSize: 'sm', color: 'text.default' });

/** A block that follows a lead paragraph: no top margin, one 16px beat. */
export const flushBlockTop4 = css.raw({ margin: '0', marginBlockStart: '4' });
