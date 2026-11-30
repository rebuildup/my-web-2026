import type { ReactNode } from 'react';
import { css, cx } from '../../../styled-system/css';
import { focusRing } from '../primitives/shared-styles';
import { type SectionTone, toneRebinds } from '../primitives/tone-styles';

/**
 * Poster-plate primitives — the print grammar of the adopted
 * direction (Issue #1386; `docs/visual/spatial-direction-2026.md`,
 * `1379-spatial/poster-plate/*.html`).
 *
 * These are the small composed parts the two rebuilt pages share:
 * the mono `TAG /` eyebrow with its registration tick, the display
 * title, the muted lead measure, the sunken stat cell, the ledger
 * row, the facet chip and the print decorations (sun disc, ring
 * reticle, registration cross, grain, perf edge, crop ticks,
 * vertical orbit label).
 *
 * Every colour resolves through semantic tokens — the studies'
 * literal hexes map onto the platform's approved steps: paper →
 * `bg.canvas`, ink → `text.default`, hairline → `border.subtle`,
 * sky → `accent.field.code`, facet hues → `accent.field.*` /
 * `mono.ink.onColour` via `toneRebinds`. Dark appearance is the
 * token layer's job, not a per-component variant.
 */

/**
 * The equal-share cell of a bordered chip/index row — exported so
 * the home facet chips and the portfolio index chips cannot drift
 * into three hand-copied literals (ui-contract C-7).
 */
export const posterChipCellStyle = /*#__PURE__*/ css({
	flex: '1',
	minWidth: '0',
});

/** The wrap measure the studies compose against (1440 − 2×96). */
export const posterWrapStyle = /*#__PURE__*/ css({
	paddingInline: { base: '6', lg: '24' },
	position: 'relative',
	zIndex: '2',
});

const tagStyle = /*#__PURE__*/ css({
	fontFamily: 'mono',
	fontSize: 'sm',
	letterSpacing: '0.28em',
	textTransform: 'uppercase',
	color: 'accent.field.code',
	marginBottom: '4',
	display: 'flex',
	alignItems: 'center',
	gap: '3',
});

const tagTickStyle = /*#__PURE__*/ css({
	width: '9',
	height: '0.5',
	backgroundColor: 'accent.field.code',
	flexShrink: '0',
});

/** `01 / Evidence — selected works` — the mono eyebrow with tick. */
export function PosterTag({ children, className }: { children?: ReactNode; className?: string }) {
	return (
		<p className={cx(tagStyle, className)}>
			<span className={tagTickStyle} aria-hidden="true" />
			{children}
		</p>
	);
}

const titleStyle = /*#__PURE__*/ css({
	fontFamily: 'heading',
	fontWeight: '700',
	fontSize: { base: '3xl', md: '5xl' },
	lineHeight: '1.2',
	color: 'text.default',
	margin: '0',
	textWrap: 'balance',
});

const titleEnStyle = /*#__PURE__*/ css({
	display: 'block',
	fontSize: { base: 'lg', md: 'xl' },
	fontWeight: '700',
	color: 'text.muted',
	letterSpacing: '0.08em',
	marginTop: '3',
});

/**
 * The section's display title. `id` is the aria anchor the section
 * labels itself with; `en` is the quiet Latin second line the poster
 * grammar prints under the Japanese statement.
 */
export function PosterTitle({
	id,
	children,
	en,
	className,
}: {
	id?: string;
	children?: ReactNode;
	en?: string;
	className?: string;
}) {
	return (
		<h2 id={id} className={cx(titleStyle, className)}>
			{children}
			{en ? <span className={titleEnStyle}>{en}</span> : null}
		</h2>
	);
}

const leadStyle = /*#__PURE__*/ css({
	fontFamily: 'sans',
	fontSize: { base: 'md', md: 'lg' },
	lineHeight: '1.85',
	color: 'text.muted',
	maxWidth: '620px',
	marginTop: '5',
	marginBottom: '0',
	textWrap: 'pretty',
});

export function PosterLead({ children, className }: { children?: ReactNode; className?: string }) {
	return <p className={cx(leadStyle, className)}>{children}</p>;
}

/* ------------------------------------------------------------------ */
/* Stat well — the sunken instrument panel of S.02                      */
/* ------------------------------------------------------------------ */

const wellStyle = /*#__PURE__*/ css({
	marginTop: '14',
	backgroundColor: 'bg.surface',
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.subtle',
	display: 'flex',
	flexDirection: { base: 'column', md: 'row' },
});

const cellStyle = /*#__PURE__*/ css({
	flex: '1',
	padding: { base: '8', md: '8' },
	paddingInline: { base: '8', md: '8' },
	borderInlineEndWidth: { base: '0', md: '1px' },
	borderBottomWidth: { base: '1px', md: '0' },
	borderInlineEndStyle: 'solid',
	borderBottomStyle: 'solid',
	borderColor: 'border.subtle',
	position: 'relative',
	'&:last-child': { borderInlineEndWidth: '0', borderBottomWidth: '0' },
});

const cellIdxStyle = /*#__PURE__*/ css({
	fontFamily: 'mono',
	fontSize: '2xs',
	letterSpacing: '0.2em',
	textTransform: 'uppercase',
	color: 'accent.field.code',
	display: 'flex',
	justifyContent: 'space-between',
});

const cellNumStyle = /*#__PURE__*/ css({
	fontFamily: 'heading',
	fontWeight: '700',
	fontSize: { base: '5xl', md: '7xl' },
	color: 'accent.field.code',
	lineHeight: '1.05',
	marginTop: '3',
});

const cellLabelStyle = /*#__PURE__*/ css({
	fontFamily: 'mono',
	fontSize: '2xs',
	letterSpacing: '0.18em',
	color: 'text.muted',
	marginTop: '3',
	textTransform: 'uppercase',
});

const cellDescStyle = /*#__PURE__*/ css({
	fontFamily: 'sans',
	fontSize: 'sm',
	color: 'text.muted',
	marginTop: '2',
	lineHeight: '1.6',
});

export interface PosterStat {
	readonly index: string;
	readonly value: string;
	readonly label: string;
	readonly description?: string;
}

/** The instrument well: bordered cells of mono index / big number / label. */
export function PosterWell({ stats }: { stats: readonly PosterStat[] }) {
	return (
		<div className={wellStyle}>
			{stats.map((stat) => (
				<div key={stat.index} className={cellStyle}>
					<div className={cellIdxStyle}>
						<span>STAT / {stat.index}</span>
						<span aria-hidden="true">■</span>
					</div>
					<div className={cellNumStyle}>{stat.value}</div>
					<div className={cellLabelStyle}>{stat.label}</div>
					{stat.description ? <div className={cellDescStyle}>{stat.description}</div> : null}
				</div>
			))}
		</div>
	);
}

/* ------------------------------------------------------------------ */
/* Ledger row — the catalogue line of /portfolio                        */
/* ------------------------------------------------------------------ */

const ledgerRowStyle = /*#__PURE__*/ css({
	display: 'grid',
	gridTemplateColumns: {
		base: '44px 64px 1fr',
		md: '70px 110px 1fr 150px 80px',
	},
	gap: { base: '3', md: '6' },
	alignItems: 'center',
	paddingBlock: '5',
	borderBottomWidth: '1px',
	borderBottomStyle: 'solid',
	borderBottomColor: 'border.subtle',
	color: 'inherit',
	textDecoration: 'none',
	_focusVisible: focusRing,
});

const ledgerNoStyle = /*#__PURE__*/ css({
	fontFamily: 'mono',
	fontSize: 'sm',
	color: 'accent.field.code',
	letterSpacing: '0.08em',
});

const ledgerThumbStyle = /*#__PURE__*/ css({
	width: '110px',
	height: '64px',
	objectFit: 'cover',
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.subtle',
	display: 'block',
	backgroundColor: 'bg.subtle',
});

const ledgerTitleStyle = /*#__PURE__*/ css({
	fontFamily: 'heading',
	fontWeight: '700',
	fontSize: { base: 'md', md: 'xl' },
	color: 'text.default',
	lineHeight: '1.3',
});

const ledgerDescStyle = /*#__PURE__*/ css({
	fontFamily: 'sans',
	fontSize: 'sm',
	color: 'text.muted',
	marginTop: '1',
	lineHeight: '1.6',
	display: { base: 'none', md: 'block' },
});

const ledgerMetaStyle = /*#__PURE__*/ css({
	fontFamily: 'mono',
	fontSize: 'xs',
	color: 'text.muted',
	letterSpacing: '0.1em',
	display: { base: 'none', md: 'block' },
});

const ledgerYearStyle = /*#__PURE__*/ css({
	fontFamily: 'mono',
	fontSize: 'sm',
	color: 'text.muted',
	textAlign: 'right',
});

/* ------------------------------------------------------------------ */
/* Facet chip — the four-gate colour票 of S.04                          */
/* ------------------------------------------------------------------ */

const chipStyle = /*#__PURE__*/ css({
	flex: '1',
	height: { base: 'auto', md: '200px' },
	display: 'flex',
	flexDirection: 'column',
	justifyContent: 'flex-end',
	padding: '5',
	position: 'relative',
	minHeight: { base: '120px', md: '0' },
	color: 'inherit',
	textDecoration: 'none',
	_focusVisible: focusRing,
});

const chipCountStyle = /*#__PURE__*/ css({
	fontFamily: 'mono',
	fontSize: 'xs',
	letterSpacing: '0.18em',
	textTransform: 'uppercase',
	opacity: '0.85',
});

const chipTitleStyle = /*#__PURE__*/ css({
	fontFamily: 'heading',
	fontWeight: '700',
	fontSize: { base: 'xl', md: '3xl' },
	marginTop: '1',
	color: '#fff',
});

const chipTitleDarkStyle = /*#__PURE__*/ css({ color: '#3f2d04' });

export interface PosterFacetChipProps {
	readonly tone: SectionTone;
	/** Light-ink chip (design/code/tool fields); writing keeps dark ink. */
	readonly darkText?: boolean;
	readonly countLabel: string;
	readonly title: string;
	readonly href?: string;
}

/** The classification colour票 — a field-coloured gate, never a page wash. */
export function PosterFacetChip({
	tone,
	darkText = false,
	countLabel,
	title,
	href,
}: PosterFacetChipProps) {
	const fieldVar: Record<string, string> = {
		'field.design': 'var(--colors-accent-field-design)',
		'field.code': 'var(--colors-accent-field-code)',
		'field.writing': 'var(--colors-accent-field-writing)',
		'field.tool': 'var(--colors-bg-subtle)',
		inverse: 'var(--colors-bg-inverse)',
		sunken: 'var(--colors-bg-subtle)',
	};
	const style = {
		...toneRebinds(tone),
		backgroundColor: fieldVar[tone] ?? 'var(--colors-bg-subtle)',
	} as const;
	const inner = (
		<>
			<span className={chipCountStyle}>{countLabel}</span>
			<span className={cx(chipTitleStyle, darkText ? chipTitleDarkStyle : undefined)}>{title}</span>
		</>
	);
	if (href) {
		return (
			<a href={href} className={chipStyle} style={style}>
				{inner}
			</a>
		);
	}
	return (
		<div className={chipStyle} style={style}>
			{inner}
		</div>
	);
}

/* ------------------------------------------------------------------ */
/* Print decorations                                                    */
/* ------------------------------------------------------------------ */

/** The radial sun disc of the poster hero. */
export function PosterSun({ className }: { className?: string }) {
	return (
		<div
			aria-hidden="true"
			className={cx(
				css({
					position: 'absolute',
					right: { base: '8', lg: '170px' },
					top: { base: '4', lg: '120px' },
					width: { base: '56', lg: '125' },
					height: { base: '56', lg: '125' },
					borderRadius: 'full',
					background:
						'radial-gradient(circle at 38% 32%, color-mix(in srgb, var(--colors-accent-field-code) 55%, var(--colors-bg-canvas)), var(--colors-accent-field-code) 55%, var(--colors-accent-field-code))',
					boxShadow:
						'0 30px 80px -20px color-mix(in srgb, var(--colors-accent-field-code) 40%, transparent)',
					opacity: '0.9',
				}),
				className,
			)}
		/>
	);
}

/** The dashed registration ring behind the hero's right side. */
export function PosterRing({ className }: { className?: string }) {
	return (
		<div
			aria-hidden="true"
			className={cx(
				css({
					position: 'absolute',
					right: { base: '4', lg: '140px' },
					top: { base: '2', lg: '90px' },
					width: { base: '72', lg: '140' },
					height: { base: '72', lg: '140' },
				}),
				className,
			)}
		>
			<svg
				viewBox="0 0 560 560"
				fill="none"
				aria-hidden="true"
				style={{ width: '100%', height: '100%' }}
			>
				<circle
					cx="280"
					cy="280"
					r="266"
					stroke="var(--colors-accent-field-code)"
					strokeWidth="2"
					strokeDasharray="2 10"
				/>
				<circle
					cx="280"
					cy="280"
					r="242"
					stroke="var(--colors-border-subtle)"
					strokeWidth="1"
					opacity=".8"
				/>
				<g stroke="var(--colors-accent-field-code)" strokeWidth="3">
					<line x1="280" y1="6" x2="280" y2="30" />
					<line x1="280" y1="530" x2="280" y2="554" />
					<line x1="6" y1="280" x2="30" y2="280" />
					<line x1="530" y1="280" x2="554" y2="280" />
				</g>
			</svg>
		</div>
	);
}

/** Registration cross — the print mark. */
export function RegMark({ className }: { className?: string }) {
	return (
		<svg
			viewBox="0 0 26 26"
			aria-hidden="true"
			className={cx(css({ width: '26px', height: '26px', opacity: '0.5' }), className)}
		>
			<g stroke="currentColor">
				<line x1="13" y1="0" x2="13" y2="26" strokeWidth="2" />
				<line x1="0" y1="13" x2="26" y2="13" strokeWidth="2" />
			</g>
			<circle cx="13" cy="13" r="11" fill="none" stroke="currentColor" strokeWidth="2" />
		</svg>
	);
}

/** The paper grain overlay — one fixed sheet per page. */
export function GrainOverlay() {
	return (
		<div
			aria-hidden="true"
			className={css({
				position: 'absolute',
				inset: '0',
				opacity: '0.025',
				backgroundImage: 'url(/spatial/grain.png)',
				backgroundSize: '256px',
				pointerEvents: 'none',
				zIndex: '0',
			})}
		/>
	);
}

/** Vertical orbit caption — the margin note of the poster sheet. */
export function OrbitLabel({ children, className }: { children?: ReactNode; className?: string }) {
	return (
		<div
			aria-hidden="true"
			className={cx(
				css({
					position: 'absolute',
					fontFamily: 'mono',
					fontSize: 'sm',
					letterSpacing: '0.22em',
					color: 'text.muted',
					textTransform: 'uppercase',
					writingMode: 'vertical-rl',
					pointerEvents: 'none',
				}),
				className,
			)}
		>
			{children}
		</div>
	);
}
