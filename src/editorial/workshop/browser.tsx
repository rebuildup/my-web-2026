import { useState } from 'react';
import { css } from '../../../styled-system/css';
import { PageSection } from '../primitives/blocks/PageSection.tsx';
import { MaterialSymbol } from '../primitives/media/Symbol.tsx';
import { ARROW_FORWARD_PATH } from '../primitives/media/materialSymbolPaths.ts';
import { focusRing } from '../primitives/type/shared-styles.ts';
import { PinnedArtifact } from './artifact';
import type { CanonLeadRow } from './canon';
import { StencilTag, workshopPrimaryActionClassName } from './devices';
import { WorkshopInk } from './ink';

/**
 * The Workshop Floor's work-order browser — the `/portfolio` hero
 * composition for Proposal L (Issue #1266, goal §15).
 *
 * Structurally distinct from Proposals J and K: instead of a left
 * sidebar rail, Proposal L lays out TOP horizontal work-order
 * selector tabs beside the page `<h1>` ("作品を見る。") and places a
 * single centered, gently tilted workbench plate underneath so the
 * entire primary showcase fits cleanly inside 1440×900.
 *
 * Interaction contract:
 *   - choices are buttons with `aria-pressed` (in-page state, no URL
 *     change or navigation);
 *   - the workbench plate is `aria-live="polite"` so switching
 *     announces the newly selected work;
 *   - both the artwork link and the deep workshop green CTA navigate
 *     to `/portfolio/<slug>`.
 */
export function WorkshopBrowser({ works }: { works: readonly CanonLeadRow[] }) {
	const [selectedSlug, setSelectedSlug] = useState(works[0]?.slug ?? null);
	const selected = works.find((work) => work.slug === selectedSlug) ?? works[0];
	if (!selected) return null;

	return (
		<PageSection
			rhythm="hero"
			hero="evidence-split"
			labelledBy="portfolio-heading"
			className={css({
				paddingBlock: { base: '6', lg: '8' },
				backgroundColor: { base: '#ebe5d8', _dark: '#1d1a16' },
				borderBottomWidth: '1px',
				borderBottomStyle: 'solid',
				borderBottomColor: 'border.subtle',
				overflowX: 'clip',
			})}
		>
			<WorkshopInk>
				{/* Top header row: page h1 + lede on the left, horizontal work-order tabs on the right */}
				<div
					className={css({
						display: 'grid',
						gridTemplateColumns: { base: '1fr', lg: 'minmax(0, 1fr) auto' },
						gap: { base: '4', lg: '6' },
						alignItems: 'end',
					})}
				>
					<div className={css({ minWidth: '0' })}>
						<h1
							id="portfolio-heading"
							lang="ja"
							className={css({
								margin: '0',
								fontFamily: 'heading',
								fontSize: 'clamp(1.85rem, 3vw, 2.5rem)',
								fontWeight: '700',
								lineHeight: '1.16',
								letterSpacing: '-0.02em',
								color: 'text.default',
								wordBreak: 'keep-all',
							})}
						>
							作品を見る。
						</h1>
						<p
							lang="ja"
							className={css({
								margin: '0',
								marginBlockStart: '2',
								fontFamily: 'sans',
								fontSize: 'md',
								lineHeight: '1.6',
								color: 'text.muted',
							})}
						>
							つくるための道具、Webとグラフィック、映像。
						</p>
					</div>

					<nav
						aria-label="代表作品を選ぶ"
						className={css({
							display: 'flex',
							flexWrap: 'wrap',
							gap: '2.5',
							alignItems: 'center',
						})}
					>
						{works.map((work) => {
							const isSelected = work.slug === selected.slug;
							return (
								<button
									key={work.slug}
									type="button"
									aria-pressed={isSelected}
									data-testid="portfolio-explorer-choice"
									data-slug={work.slug}
									onClick={() => setSelectedSlug(work.slug)}
									className={css({
										display: 'inline-flex',
										alignItems: 'baseline',
										gap: '2',
										minHeight: '11',
										paddingBlock: '2',
										paddingInline: '4',
										borderRadius: 'md',
										borderWidth: '1px',
										borderStyle: 'solid',
										borderColor: isSelected ? '#1f5a47' : 'border.strong',
										backgroundColor: isSelected ? '#1f5a47' : 'workshop.paper',
										color: isSelected ? '#ffffff' : 'text.default',
										fontFamily: 'sans',
										fontSize: 'sm',
										fontWeight: '700',
										lineHeight: '1.2',
										cursor: 'pointer',
										whiteSpace: 'nowrap',
										boxShadow: isSelected
											? '0 4px 10px rgba(31, 90, 71, 0.25)'
											: '0 2px 4px rgba(11, 16, 32, 0.08)',
										transition: 'background-color 140ms ease, border-color 140ms ease',
										_hover: {
											backgroundColor: isSelected ? '#174536' : 'workshop.paperShade',
										},
										_focusVisible: focusRing,
									})}
								>
									<span>{work.shortTitle}</span>
									{!work.shortTitle.includes(work.year) ? (
										<span
											className={css({
												fontFamily: 'mono',
												fontSize: 'xs',
												fontWeight: '500',
												opacity: isSelected ? '0.88' : '0.72',
											})}
										>
											{work.year}
										</span>
									) : null}
								</button>
							);
						})}
					</nav>
				</div>

				{/* Centered large tilted workbench plate */}
				<article
					aria-live="polite"
					data-testid="portfolio-explorer-panel"
					data-selected={selected.slug}
					className={css({
						maxWidth: '1000px',
						marginInline: 'auto',
						marginBlockStart: { base: '5', lg: '6' },
					})}
				>
					<PinnedArtifact fastener="clip" tilt={-0.6} tone="paper">
						<div
							className={css({
								display: 'grid',
								gridTemplateColumns: { base: '1fr', md: 'minmax(0, 1.32fr) minmax(0, 1fr)' },
								gap: { base: '5', lg: '7' },
								alignItems: 'center',
							})}
						>
							<div className={css({ minWidth: '0' })}>
								<a
									href={`/portfolio/${selected.slug}`}
									data-testid="portfolio-explorer-detail-link"
									className={css({
										display: 'block',
										borderRadius: '2px',
										overflow: 'hidden',
										backgroundColor: 'bg.subtle',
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
											display: 'block',
											width: '100%',
											height: 'auto',
											maxHeight: { base: '240px', lg: '360px' },
											objectFit: 'contain',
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
							</div>

							<div
								className={css({
									display: 'flex',
									flexDirection: 'column',
									gap: '3',
									minWidth: '0',
								})}
							>
								<div>
									<StencilTag>{selected.mediumJa}</StencilTag>
								</div>
								<h2
									lang="ja"
									className={css({
										margin: '0',
										fontFamily: 'heading',
										fontSize: { base: 'xl', lg: '2xl' },
										fontWeight: '700',
										lineHeight: '1.24',
										letterSpacing: '-0.015em',
										color: 'text.default',
										wordBreak: 'keep-all',
										overflowWrap: 'break-word',
									})}
								>
									{selected.title}
								</h2>
								<p
									className={css({
										margin: '0',
										fontFamily: 'mono',
										fontSize: 'sm',
										color: 'text.muted',
									})}
								>
									{`${selected.year} / 担当 ${selected.roleJa}`}
								</p>
								<p
									lang="ja"
									className={css({
										margin: '0',
										fontFamily: 'sans',
										fontSize: 'md',
										lineHeight: '1.65',
										color: 'text.default',
									})}
								>
									{selected.descriptionJa}
								</p>
								<div className={css({ marginBlockStart: '2' })}>
									<a
										href={`/portfolio/${selected.slug}`}
										data-testid="portfolio-explorer-open"
										className={workshopPrimaryActionClassName}
									>
										<span>作品の詳細を見る</span>
										<MaterialSymbol d={ARROW_FORWARD_PATH} size={16} />
									</a>
								</div>
							</div>
						</div>
					</PinnedArtifact>
				</article>
			</WorkshopInk>
		</PageSection>
	);
}
