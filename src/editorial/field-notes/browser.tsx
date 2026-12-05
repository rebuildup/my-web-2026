import { useState } from 'react';
import { css } from '../../../styled-system/css';
import { focusRing } from '../primitives/shared-styles';
import type { CanonLeadRow } from './canon';

/**
 * The Field Notes specimen browser — the `/portfolio` composition
 * for proposal K (Issue #1266, goal §15).
 *
 * The settled publication design gives Portfolio ONE primary layer:
 * the visitor picks a work from the canon selection and the sheet
 * syncs — the same artwork, the same 担当, the same detail link as
 * the work's detail page (goal §15.3 Portfolio row: 選択時に画像と
 * 詳細リンクを同期). The full catalogue with its facets / search
 * stays the functional layer below (`PortfolioList`); this component
 * never enumerates the archive.
 *
 * Grammar (field notes): the chosen work is a PASTED SPECIMEN SHEET
 * — the picture on the left, the observation record (採取 data:
 * title, 担当, medium, year) beside it, the detail action at the
 * record's end. The choice rail is the notebook's index.
 *
 * Interaction contract:
 *   - the choices are buttons with `aria-pressed` (not links): the
 *     selection is in-page state, no URL change, no navigation;
 *   - the panel is `aria-live="polite"` so a switch announces the
 *     work that now occupies the sheet;
 *   - every work's plate links into its detail route with the same
 *     slug the choice button names;
 *   - a work whose cover failed to resolve renders the canon's own
 *     committed material (the mapper's fallback) — the sheet never
 *     paints an empty frame.
 */
export function FieldNotesBrowser({ works }: { works: readonly CanonLeadRow[] }) {
	const [selectedSlug, setSelectedSlug] = useState(works[0]?.slug ?? null);
	const selected = works.find((work) => work.slug === selectedSlug) ?? works[0];
	if (!selected) return null;
	return (
		<section
			aria-label="代表作品"
			className={css({
				borderTopWidth: '1px',
				borderTopStyle: 'solid',
				borderTopColor: 'border.subtle',
			})}
		>
			<div
				className={css({
					display: 'grid',
					gridTemplateColumns: { base: '1fr', lg: '300px 1fr' },
					gap: { base: '6', lg: '12' },
					maxWidth: '1200px',
					marginInline: 'auto',
					paddingBlock: { base: '7', lg: '9' },
					paddingInline: { base: '5', lg: '6' },
				})}
			>
				<nav
					aria-label="代表作品を選ぶ"
					className={css({
						borderInlineEndWidth: { base: '0', lg: '1px' },
						borderInlineEndStyle: { base: 'none', lg: 'solid' },
						borderInlineEndColor: { base: 'none', lg: 'border.subtle' },
						paddingInlineEnd: { base: '0', lg: '7' },
						display: { base: 'flex', lg: 'block' },
						gap: '3',
						flexWrap: 'wrap',
					})}
				>
					{works.map((work) => (
						<button
							key={work.slug}
							type="button"
							aria-pressed={work.slug === selected.slug}
							data-testid="portfolio-explorer-choice"
							data-slug={work.slug}
							onClick={() => setSelectedSlug(work.slug)}
							className={css({
								display: 'block',
								width: { base: 'auto', lg: '100%' },
								flex: { base: '1 1 140px', lg: 'none' },
								textAlign: 'left',
								border: '0',
								background: 'transparent',
								color: 'text.default',
								paddingBlock: '5',
								paddingInline: '0',
								borderBlockEndWidth: '1px',
								borderBlockEndStyle: 'solid',
								borderBlockEndColor: 'border.subtle',
								cursor: 'pointer',
								minWidth: '0',
								_focusVisible: focusRing,
								'&[aria-pressed="true"]': {
									borderInlineStartWidth: '4px',
									borderInlineStartStyle: 'solid',
									borderInlineStartColor: 'accent.default',
									paddingInlineStart: '4',
								},
							})}
						>
							<strong
								className={css({
									display: 'block',
									fontFamily: 'sans',
									fontSize: { base: 'md', lg: 'xl' },
									fontWeight: '700',
								})}
							>
								{work.title}
							</strong>
							<span
								className={css({
									display: 'block',
									fontFamily: 'mono',
									fontSize: 'xs',
									color: 'text.muted',
									marginBlockStart: '1',
								})}
							>
								{`${work.roleJa} / ${work.year}`}
							</span>
						</button>
					))}
				</nav>
				<article
					aria-live="polite"
					data-testid="portfolio-explorer-panel"
					data-selected={selected.slug}
					className={css({ minWidth: '0' })}
				>
					<img
						src={selected.coverUrl}
						alt={selected.coverAlt}
						width={selected.coverWidth ?? undefined}
						height={selected.coverHeight ?? undefined}
						decoding="async"
						loading="eager"
						className={css({
							width: '100%',
							maxHeight: { base: '230px', lg: '400px' },
							objectFit: 'contain',
						})}
					/>
					<div
						className={css({
							display: 'grid',
							gridTemplateColumns: { base: '1fr', sm: '1fr 1fr' },
							gap: '6',
							borderTopWidth: '1px',
							borderTopStyle: 'solid',
							borderTopColor: 'border.subtle',
							paddingBlockStart: '5',
							marginBlockStart: '5',
						})}
					>
						<div>
							<p
								className={css({
									margin: '0',
									fontFamily: 'mono',
									fontSize: 'xs',
									letterSpacing: '0.05em',
									color: 'text.muted',
								})}
							>
								{selected.materialCaption}
							</p>
							<h3
								className={css({
									margin: '0',
									marginBlockStart: '2',
									fontFamily: 'heading',
									fontSize: '3xl',
									fontWeight: '700',
									color: 'text.default',
								})}
							>
								{selected.title}
							</h3>
							<p
								lang="ja"
								className={css({
									margin: '0',
									marginBlockStart: '3',
									fontFamily: 'sans',
									fontSize: 'sm',
									lineHeight: '1.7',
									color: 'text.muted',
								})}
							>
								{selected.descriptionJa}
							</p>
						</div>
						<div>
							<p
								lang="ja"
								className={css({
									margin: '0',
									fontFamily: 'sans',
									fontSize: 'sm',
									color: 'text.default',
								})}
							>
								<span className={css({ color: 'text.muted' })}>{`${selected.year} / `}</span>
								{`担当 ${selected.roleJa}`}
							</p>
							<p
								className={css({
									margin: '0',
									marginBlockStart: '1',
									fontFamily: 'mono',
									fontSize: 'xs',
									color: 'text.muted',
								})}
							>
								{selected.mediumJa}
							</p>
							<a
								href={`/portfolio/${selected.slug}`}
								data-testid="portfolio-explorer-detail-link"
								className={css({
									display: 'inline-flex',
									alignItems: 'center',
									gap: '2',
									marginBlockStart: '4',
									paddingInline: '4',
									paddingBlock: '2',
									backgroundColor: 'accent.default',
									color: 'text.inverse',
									fontFamily: 'sans',
									fontSize: 'sm',
									fontWeight: '700',
									textDecoration: 'none',
									_focusVisible: focusRing,
								})}
							>
								作品の詳細を見る
							</a>
						</div>
					</div>
				</article>
			</div>
		</section>
	);
}
