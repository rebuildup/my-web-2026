import { useState } from 'react';
import { css } from '../../../styled-system/css';
import { Button } from '../primitives/Button';
import { focusRing } from '../primitives/shared-styles';
import { PinnedArtifact } from './artifact';
import type { CanonLeadRow } from './canon';
import { StencilTag } from './devices';
import { WorkshopInk } from './ink';
import { PegboardPanel } from './shelf';

/**
 * The Workshop Floor's work-order browser — the `/portfolio`
 * composition for proposal L (Issue #1266, goal §15).
 *
 * The settled publication design gives Portfolio ONE primary layer:
 * the visitor picks a work order and the bench syncs — the same
 * print, the same 担当, the same detail link as the work's detail
 * page (goal §15.3 Portfolio row). The full catalogue with its
 * facets / search stays the functional layer below (`PortfolioList`);
 * this component never enumerates the archive.
 *
 * Grammar (workshop floor): the chosen work is the sheet on the
 * mat — the print on the left, the job ticket (title, 担当, medium,
 * year, provenance caption) beside it, the detail action clipped to
 * the ticket's foot. The choice rail is the pegboard's order hooks.
 *
 * Interaction contract:
 *   - the choices are buttons with `aria-pressed` (not links): the
 *     selection is in-page state, no URL change, no navigation;
 *   - the panel is `aria-live="polite"` so a switch announces the
 *     work now on the bench;
 *   - every work's plate links into its detail route with the same
 *     slug the choice button names;
 *   - a work whose cover failed to resolve renders the canon's own
 *     committed material (the mapper's fallback).
 */
export function WorkshopBrowser({ works }: { works: readonly CanonLeadRow[] }) {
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
				paddingBlock: { base: '8', lg: '10' },
			})}
		>
			<WorkshopInk>
				<PegboardPanel
					className={css({
						maxWidth: '1200px',
						marginInline: 'auto',
					})}
				>
					<div
						className={css({
							display: 'grid',
							gridTemplateColumns: { base: '1fr', lg: '280px 1fr' },
							gap: { base: '6', lg: '8' },
						})}
					>
						<nav
							aria-label="代表作品を選ぶ"
							className={css({
								display: { base: 'flex', lg: 'grid' },
								gap: { base: '3', lg: '4' },
								flexWrap: 'wrap',
								alignContent: 'start',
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
										display: 'flex',
										flexDirection: 'column',
										gap: '1',
										textAlign: 'left',
										background: 'transparent',
										border: '0',
										borderBottomWidth: { base: '3px', lg: '1px' },
										borderBottomStyle: 'solid',
										borderBottomColor: 'border.subtle',
										padding: { base: '10px 4px', lg: '14px 4px' },
										cursor: 'pointer',
										minWidth: '0',
										color: 'text.default',
										_focusVisible: focusRing,
										'&[aria-pressed="true"]': {
											borderBottomColor: 'workshop.toolYellow',
										},
									})}
								>
									<strong
										className={css({ fontSize: { base: 'md', lg: 'lg' }, fontWeight: '700' })}
									>
										{work.title}
									</strong>
									<span
										className={css({ fontFamily: 'mono', fontSize: 'xs', color: 'text.muted' })}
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
							<div
								className={css({
									display: 'grid',
									gridTemplateColumns: { base: '1fr', lg: '1.2fr 1fr' },
									gap: { base: '6', lg: '8' },
									alignItems: 'start',
								})}
							>
								<PinnedArtifact fastener="pin" tilt={-0.8} tone="paperShade">
									<a
										href={`/portfolio/${selected.slug}`}
										data-testid="portfolio-explorer-detail-link"
										className={css({ display: 'block', color: 'inherit', textDecoration: 'none' })}
									>
										<img
											src={selected.coverUrl}
											alt={selected.coverAlt}
											width={selected.coverWidth ?? undefined}
											height={selected.coverHeight ?? undefined}
											decoding="async"
											loading="eager"
											className={css({
												display: 'block',
												width: '100%',
												height: 'auto',
												maxHeight: { base: '260px', lg: '420px' },
												objectFit: 'contain',
												backgroundColor: 'bg.subtle',
											})}
										/>
									</a>
									<p
										className={css({
											margin: '2 0 0',
											fontFamily: 'mono',
											fontSize: 'xs',
											color: 'text.muted',
										})}
									>
										{selected.materialCaption}
									</p>
								</PinnedArtifact>
								<PinnedArtifact fastener="clip" tilt={0.7} tone="paper">
									<StencilTag>{selected.mediumJa}</StencilTag>
									<h3
										className={css({
											margin: '0',
											marginBlockStart: '4',
											fontSize: { base: 'xl', lg: '2xl' },
											fontWeight: '700',
											lineHeight: '1.25',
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
											fontSize: 'md',
											lineHeight: '1.7',
											color: 'text.muted',
										})}
									>
										{selected.descriptionJa}
									</p>
									<p
										className={css({
											margin: '0',
											marginBlockStart: '4',
											fontFamily: 'mono',
											fontSize: 'sm',
											color: 'text.default',
										})}
									>
										{`${selected.year} / 担当 ${selected.roleJa}`}
									</p>
									<div className={css({ marginBlockStart: '5' })}>
										<Button
											as="a"
											href={`/portfolio/${selected.slug}`}
											variant="primary"
											data-testid="portfolio-explorer-open"
										>
											作品の詳細を見る
										</Button>
									</div>
								</PinnedArtifact>
							</div>
						</article>
					</div>
				</PegboardPanel>
			</WorkshopInk>
		</section>
	);
}
