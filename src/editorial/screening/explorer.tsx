import { useState } from 'react';
import { css } from '../../../styled-system/css';
import { focusRing } from '../primitives/shared-styles';
import type { CanonLeadRow } from './canon';

/**
 * The Screening Room's programme explorer — the `/portfolio`
 * composition for proposal J (Issue #1266, goal §15).
 *
 * The settled publication design gives Portfolio ONE primary layer:
 * the visitor picks a work from the canon selection and the stage
 * syncs — the same artwork, the same 担当, the same detail link as
 * the work's detail page (goal §15.3 Portfolio row: 選択時に画像と
 * 詳細リンクを同期). The full catalogue with its facets / search
 * stays the functional layer below (rendered by `PortfolioList`);
 * this component never enumerates the archive.
 *
 * Interaction contract:
 *   - the choices are buttons with `aria-pressed` (not links): the
 *     selection is in-page state, no URL change, no navigation;
 *   - the panel is `aria-live="polite"` so a switch announces the
 *     work that now occupies the stage;
 *   - every work's plate links into its detail route with the same
 *     slug the choice button names — choice, plate and detail can
 *     never disagree;
 *   - a work whose cover failed to resolve renders the canon's own
 *     committed material (the mapper's fallback) — the stage never
 *     paints an empty frame.
 */
export function ScreeningExplorer({ works }: { works: readonly CanonLeadRow[] }) {
	const [selectedSlug, setSelectedSlug] = useState(works[0]?.slug ?? null);
	const selected = works.find((work) => work.slug === selectedSlug) ?? works[0];
	if (!selected) return null;
	return (
		<section
			aria-label="代表作品"
			className={css({
				backgroundColor: '#171322',
				color: '#ffffff',
				paddingBlock: { base: '8', lg: '12' },
			})}
		>
			<div
				className={css({
					display: 'grid',
					gridTemplateColumns: { base: '1fr', lg: '0.8fr 1.5fr' },
					gap: { base: '6', lg: '10' },
					maxWidth: '1200px',
					marginInline: 'auto',
					paddingInline: { base: '5', lg: '6' },
				})}
			>
				<nav
					aria-label="代表作品を選ぶ"
					className={css({
						display: { base: 'flex', lg: 'grid' },
						gap: { base: '3', lg: '4' },
						flexWrap: 'wrap',
						alignContent: 'start',
						alignItems: 'stretch',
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
								background: 'transparent',
								border: '0',
								borderBottomWidth: { base: '3px', lg: '1px' },
								borderBottomStyle: 'solid',
								borderBottomColor: '#5c536d',
								color: '#d8d0e6',
								textAlign: 'left',
								padding: { base: '12px 4px', lg: '18px 4px' },
								flex: { base: '1 1 140px', lg: 'auto' },
								cursor: 'pointer',
								minWidth: '0',
								_focusVisible: focusRing,
								'&[aria-pressed="true"]': {
									color: '#ffffff',
									borderBottomColor: '#c5b6ff',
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
									fontFamily: 'sans',
									fontSize: 'sm',
									color: '#b7adc9',
									marginBlockStart: '1',
								})}
							>
								{work.roleJa}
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
					<div
						className={css({
							display: 'flex',
							flexWrap: 'wrap',
							alignItems: 'baseline',
							justifyContent: 'space-between',
							gap: '4',
							marginBlockEnd: '5',
						})}
					>
						<div className={css({ minWidth: '0' })}>
							<div
								className={css({
									display: 'flex',
									justifyContent: 'space-between',
									gap: '4',
									flexWrap: 'wrap',
									fontSize: 'sm',
									color: '#e4dff0',
								})}
							>
								<strong className={css({ fontSize: '2xl', fontWeight: '700', color: '#ffffff' })}>
									{selected.title}
								</strong>
								<span>{`${selected.roleJa} / ${selected.year}`}</span>
							</div>
							<p
								lang="ja"
								className={css({
									margin: '0',
									marginBlockStart: '2',
									fontFamily: 'sans',
									fontSize: 'sm',
									lineHeight: '1.7',
									color: '#b7adc9',
								})}
							>
								{selected.descriptionJa}
							</p>
						</div>
					</div>
					<a
						href={`/portfolio/${selected.slug}`}
						data-testid="portfolio-explorer-detail-link"
						className={css({
							position: 'relative',
							display: 'block',
							color: 'inherit',
							textDecoration: 'none',
							_focusVisible: focusRing,
						})}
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
								maxHeight: { base: '240px', lg: '440px' },
								objectFit: 'contain',
								backgroundColor: '#ffffff',
							})}
						/>
						{/* The detail entry rides the artwork itself — the
						    first view answers "and then what" without the
						    reader hunting a separate link (review round 1,
						    risk 2). */}
						<span
							className={css({
								position: 'absolute',
								top: '4',
								right: '4',
								display: 'inline-flex',
								alignItems: 'center',
								gap: '2',
								paddingInline: '4',
								paddingBlock: '2',
								backgroundColor: '#dfd6ff',
								color: '#211448',
								fontFamily: 'sans',
								fontSize: 'sm',
								fontWeight: '700',
							})}
						>
							作品の詳細を見る
						</span>
					</a>
				</article>
			</div>
		</section>
	);
}
