import type { ReactNode } from 'react';
import { css, cx } from '../../../styled-system/css';
import { focusRing } from '../primitives/type/shared-styles.ts';
import { FilmPerforation, TimecodeChip, screeningTimecode } from './film';

/**
 * screening/chrome — the Screening Room proposal's page-level chrome
 * (Issue #1266, proposal J): the marquee masthead every public page
 * shares and the "theater program" header a subpage opens with.
 *
 * Display-only. Callers own their navigation and their heading
 * hierarchy; this module owns the frame they sit in.
 */

export interface ScreeningMastheadProps {
	/** What is on the marquee — e.g. 'NOW SHOWING', ' matinée '. */
	marquee?: string;
	/** The publication name shown as the masthead's anchor. */
	title?: string;
	titleHref?: string;
	/** Deterministic timecode seed for the right-hand chip. */
	timecodeSeed?: number;
	/** Navigation slot — rendered inside the bar, right of the title. */
	children?: ReactNode;
	className?: string;
}

/**
 * The marquee masthead: an inverse band edged by film perforations,
 * carrying the "now showing" legend, the site wordmark and a
 * timecode. In the light appearance the band is near-black (the
 * evening screening room); in dark it flips to near-white (the
 * concept's daylight screening room) — `bg.inverse` / `text.inverse`
 * already encode that inversion.
 */
export function ScreeningMasthead({
	marquee = 'NOW SHOWING',
	title = 'rebuildup.dev',
	titleHref = '/',
	timecodeSeed = 0,
	children,
	className,
}: ScreeningMastheadProps) {
	return (
		<header
			className={cx(
				css({
					backgroundColor: '#120f1c',
					color: '#f4f1fb',
					borderBlockEndWidth: '1px',
					borderBlockEndStyle: 'solid',
					borderBlockEndColor: 'rgba(223, 214, 255, 0.16)',
				}),
				className,
			)}
		>
			<FilmPerforation
				className={css({
					display: 'block',
					width: '100%',
					height: '12px',
					color: 'rgba(223, 214, 255, 0.45)',
					opacity: '0.65',
				})}
			/>
			<div
				className={css({
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'space-between',
					gap: '4',
					paddingBlock: '3',
					paddingInline: { base: '4', lg: '10' },
					flexWrap: 'wrap',
					// Query container for the nav slot's strip/menu
					// decision — the same `NAV_STRIP_QUERY` contract
					// `PublicNav` uses, so the masthead's roster
					// collapses at the same text-fit threshold the
					// subpage chrome does (vision-review round 2).
					containerType: 'inline-size',
				})}
			>
				<div
					className={css({
						display: 'flex',
						alignItems: 'baseline',
						gap: { base: '2.5', sm: '4' },
						minWidth: '0',
					})}
				>
					<span
						className={css({
							fontFamily: 'mono',
							fontSize: { base: 'xs', sm: 'md' },
							fontWeight: '600',
							letterSpacing: { base: '0.12em', sm: '0.18em' },
							textTransform: 'uppercase',
							color: '#f5c451',
							whiteSpace: 'nowrap',
						})}
					>
						{marquee}
					</span>
					<a
						href={titleHref}
						className={css({
							fontFamily: 'sans',
							fontSize: { base: 'md', sm: 'lg' },
							fontWeight: '800',
							letterSpacing: '-0.02em',
							color: '#ffffff',
							textDecoration: 'none',
							_focusVisible: focusRing,
						})}
					>
						{title}
					</a>
				</div>
				<div
					className={css({
						display: 'flex',
						alignItems: 'center',
						gap: { base: '3', sm: '6' },
						minWidth: '0',
						// When the bar wraps (narrow viewports) this
						// cluster is alone on its flex line; the auto
						// margin keeps it at the bar's inline end
						// instead of the start (round-2 review: the
						// masthead's second row read left-aligned).
						marginInlineStart: 'auto',
						// Containing block for the nav slot's dropdown
						// panel — the panel must anchor to the BAR's
						// inline end, not to the narrow nav box.
						position: 'relative',
					})}
				>
					{children}
					{/* Inherits the masthead's `text.inverse` ink. Hidden on mobile
					    so NOW SHOWING + samuido + Menu stay cleanly balanced on one row. */}
					<TimecodeChip
						seed={timecodeSeed}
						className={css({ display: { base: 'none', sm: 'inline' } })}
					/>
				</div>
			</div>
			<FilmPerforation
				className={css({
					display: 'block',
					width: '100%',
					height: '12px',
					color: 'rgba(223, 214, 255, 0.45)',
					opacity: '0.65',
				})}
			/>
		</header>
	);
}

export interface ScreeningPageHeaderProps {
	/** Scene ordinal shown as the eyebrow (`SCENE 02`). */
	scene: number;
	/** Short all-caps legend beside the ordinal. */
	legend?: string;
	/** The page's single `<h1>` content. */
	title: ReactNode;
	/** Optional muted standfirst under the title. */
	description?: ReactNode;
	/** Optional slot beside/below the heading cluster (badges, actions). */
	children?: ReactNode;
	timecodeSeed?: number;
	className?: string;
}

/**
 * The "theater program" header a Screening Room page opens with:
 * a scene eyebrow with timecode, the display title, an optional
 * standfirst and a caller slot. Semantic contract: renders exactly
 * one `<h1>`; pages that already own an h1 must not use this.
 */
export function ScreeningPageHeader({
	scene,
	legend,
	title,
	description,
	children,
	timecodeSeed = 0,
	className,
}: ScreeningPageHeaderProps) {
	return (
		<header
			className={cx(
				css({
					display: 'flex',
					flexDirection: 'column',
					gap: '4',
				}),
				className,
			)}
		>
			<div
				className={css({
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'space-between',
					gap: '4',
				})}
			>
				<span
					className={css({
						fontFamily: 'mono',
						fontSize: 'sm',
						letterSpacing: '0.14em',
						textTransform: 'uppercase',
						color: 'text.muted',
					})}
				>
					SCENE {String(scene).padStart(2, '0')}
					{legend ? ` — ${legend}` : ''}
				</span>
				<TimecodeChip seed={timecodeSeed} />
			</div>
			<h1
				className={css({
					margin: '0',
					fontFamily: 'heading',
					fontSize: { base: '3xl', lg: '4xl' },
					fontWeight: '700',
					lineHeight: '1.15',
					letterSpacing: '-0.02em',
					color: 'text.default',
					textWrap: 'balance',
				})}
			>
				{title}
			</h1>
			{description ? (
				<p
					className={css({
						margin: '0',
						maxWidth: '640px',
						fontFamily: 'sans',
						fontSize: 'md',
						lineHeight: '1.7',
						color: 'text.muted',
						textWrap: 'pretty',
					})}
				>
					{description}
				</p>
			) : null}
			{children}
		</header>
	);
}

export interface ScreeningAttractBandProps {
	/** Marquee legend — e.g. 'NOW SHOWING', 'PREVIEW ROOM'. */
	legend: string;
	/** Optional secondary line — e.g. the work's title. Real text. */
	title?: ReactNode;
	/** Deterministic timecode seed for the right-hand chip. */
	timecodeSeed?: number;
	/** Optional slot between legend and timecode (links, badges). */
	children?: ReactNode;
	className?: string;
}

/**
 * ScreeningAttractBand — the inter-title every Screening Room page
 * carries under its navigation: an inverse marquee strip edged by
 * film perforations, a "now showing" legend, an optional title line
 * and a timecode. It is intentionally NOT a heading — the page's own
 * `<h1>` lives in its content — so it can sit on any route without
 * touching the heading contract. The perforations, the changeover
 * mark and the timecode are decorative (`aria-hidden`); the legend
 * and title are real text.
 */
export function ScreeningAttractBand({
	legend,
	title,
	timecodeSeed = 0,
	children,
	className,
}: ScreeningAttractBandProps) {
	return (
		<div
			className={cx(
				css({
					backgroundColor: '#171322',
					color: '#f4f1fb',
					borderBlockEndWidth: '1px',
					borderBlockEndStyle: 'solid',
					borderBlockEndColor: 'rgba(223, 214, 255, 0.14)',
				}),
				className,
			)}
		>
			<div
				className={css({
					maxWidth: '64rem',
					marginInline: 'auto',
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'space-between',
					gap: '4',
					paddingBlock: '1.5',
					paddingInline: { base: '4', md: '6', lg: '8' },
					flexWrap: 'nowrap',
				})}
			>
				<div
					className={css({
						display: 'flex',
						alignItems: 'baseline',
						gap: '3',
						minWidth: '0',
						flexWrap: 'nowrap',
						overflow: 'hidden',
					})}
				>
					<span
						className={css({
							fontFamily: 'mono',
							fontSize: 'xs',
							fontWeight: '600',
							letterSpacing: '0.16em',
							textTransform: 'uppercase',
							color: 'warning.300',
							whiteSpace: 'nowrap',
							flexShrink: '0',
						})}
					>
						{legend}
					</span>
					{title ? (
						<span
							className={css({
								fontFamily: 'sans',
								fontSize: 'xs',
								fontWeight: '600',
								color: '#e4dff0',
								whiteSpace: 'nowrap',
								overflow: 'hidden',
								textOverflow: 'ellipsis',
								minWidth: '0',
							})}
						>
							{title}
						</span>
					) : null}
					{children}
				</div>
				<div
					className={css({
						display: { base: 'none', md: 'flex' },
						alignItems: 'center',
						gap: '3',
						flexShrink: '0',
						color: '#c4bad9',
					})}
				>
					<img
						src="/v2/j/changeover.svg"
						alt=""
						aria-hidden="true"
						width={16}
						height={16}
						loading="eager"
						decoding="async"
					/>
					<TimecodeChip seed={timecodeSeed} className={css({ fontSize: 'xs' })} />
				</div>
			</div>
		</div>
	);
}

/**
 * A quiet on-light variant of the masthead legend used inside page
 * bodies — the "coming attractions" line. Decorative mono caps.
 */
export function ScreeningLegend({
	children,
	className,
}: {
	children: ReactNode;
	className?: string;
}) {
	return (
		<span
			className={cx(
				css({
					fontFamily: 'mono',
					fontSize: 'sm',
					fontWeight: '500',
					letterSpacing: '0.16em',
					textTransform: 'uppercase',
					color: 'text.default',
				}),
				className,
			)}
		>
			{children}
		</span>
	);
}

export { screeningTimecode };
