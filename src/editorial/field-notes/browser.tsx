import { useState } from 'react';
import { css } from '../../../styled-system/css';
import { Container } from '../primitives/layout/Container.tsx';
import { focusRing } from '../primitives/type/shared-styles.ts';
import type { CanonLeadRow } from './canon';
import { FieldActionLink, FigStamp, MarginNote, Tape } from './parts/marks.tsx';
import { FieldPaper } from './parts/paper.tsx';

/**
 * The Field Notes specimen browser — the `/portfolio` hero and
 * primary interaction surface for proposal K (Issue #1266, goal §15).
 *
 * The settled publication design gives Portfolio ONE primary hero
 * layer (no double-hero): this component owns the page's single
 * `<h1>` ("作品を見る。") and lede ("制作したものと、そこで担当したこと。"),
 * paired with the Field Notes specimen spread:
 *   - ruled notebook left index (`01` / `02` / `03`) with active
 *     cobalt bar (`#1d4ed8` / `_dark: #60a5fa`);
 *   - framed `FieldPaper` specimen plate on the right with tape,
 *     work-native image, honest caption, 2-column observation record,
 *     and high-contrast cobalt primary button (`作品の詳細を見る`).
 *
 * The full catalogue with facets / exhibition views / pagination
 * sits cleanly below as `PortfolioList` (`hideHeroShowcase`).
 *
 * Interaction contract:
 *   - choices are buttons with `aria-pressed` (in-page state, no URL
 *     change);
 *   - the panel is `aria-live="polite"` with `data-selected`;
 *   - `data-testid`s: `portfolio-explorer-choice`,
 *     `portfolio-explorer-panel`, `portfolio-explorer-detail-link`.
 */
export function FieldNotesBrowser({ works }: { works: readonly CanonLeadRow[] }) {
	const [selectedSlug, setSelectedSlug] = useState(works[0]?.slug ?? null);
	const selectedIndex = Math.max(
		0,
		works.findIndex((work) => work.slug === selectedSlug),
	);
	const selected = works[selectedIndex] ?? works[0];
	if (!selected) return null;

	const figLabel = `FIG.${String(selectedIndex + 1).padStart(2, '0')}`;

	return (
		<section
			aria-labelledby="portfolio-heading"
			data-rhythm="hero"
			data-hero="evidence-split"
			className={css({
				paddingBlockStart: { base: '5', lg: '6' },
				paddingBlockEnd: { base: '7', lg: '8' },
			})}
		>
			<Container>
				<header
					className={css({
						display: 'flex',
						flexWrap: 'wrap',
						alignItems: 'baseline',
						justifyContent: 'space-between',
						gap: '3',
						paddingBlockEnd: '4',
						marginBlockEnd: '5',
						borderBlockEndWidth: '1px',
						borderBlockEndStyle: 'solid',
						borderBlockEndColor: 'border.subtle',
					})}
				>
					<div className={css({ display: 'flex', flexDirection: 'column', gap: '1' })}>
						<p
							className={css({
								margin: '0',
								display: 'inline-flex',
								alignItems: 'center',
								gap: '2',
								fontFamily: 'mono',
								fontSize: 'xs',
								letterSpacing: '0.1em',
								textTransform: 'uppercase',
								color: 'text.muted',
							})}
						>
							<span>Field log — CH.00 · Portfolio</span>
							<FigStamp fig="INDEX.01" />
						</p>
						<h1
							id="portfolio-heading"
							lang="ja"
							className={css({
								margin: '0',
								fontFamily: 'heading',
								fontSize: { base: '1.75rem', lg: '2.25rem' },
								fontWeight: '700',
								lineHeight: '1.15',
								letterSpacing: '-0.03em',
								color: 'text.default',
							})}
						>
							作品を見る。
						</h1>
					</div>
					<p
						lang="ja"
						className={css({
							margin: '0',
							fontFamily: 'sans',
							fontSize: 'md',
							lineHeight: '1.6',
							color: 'text.muted',
						})}
					>
						制作したものと、そこで担当したこと。
					</p>
				</header>

				<div
					className={css({
						display: 'grid',
						gridTemplateColumns: { base: '1fr', lg: '290px minmax(0, 1fr)' },
						gap: { base: '6', lg: '8' },
						alignItems: 'start',
					})}
				>
					<nav
						aria-label="代表作品を選ぶ"
						className={css({
							borderInlineEndWidth: { base: '0', lg: '1px' },
							borderInlineEndStyle: { base: 'none', lg: 'solid' },
							borderInlineEndColor: { base: 'none', lg: 'border.subtle' },
							paddingInlineEnd: { base: '0', lg: '6' },
							display: { base: 'flex', lg: 'flex' },
							flexDirection: { base: 'row', lg: 'column' },
							gap: { base: '2', lg: '0' },
							flexWrap: { base: 'wrap', lg: 'nowrap' },
						})}
					>
						{works.map((work, index) => {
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
										display: 'flex',
										flexDirection: 'column',
										alignItems: 'flex-start',
										justifyContent: 'flex-start',
										alignContent: 'start',
										width: { base: 'auto', lg: '100%' },
										flex: { base: '1 1 160px', lg: 'none' },
										textAlign: 'left',
										border: '0',
										backgroundColor: isSelected ? 'note.stock' : 'transparent',
										color: 'text.default',
										paddingBlock: '4',
										paddingInline: '3',
										borderBlockEndWidth: '1px',
										borderBlockEndStyle: 'solid',
										borderBlockEndColor: 'border.subtle',
										borderInlineStartWidth: '4px',
										borderInlineStartStyle: 'solid',
										borderInlineStartColor: isSelected
											? { base: '#1d4ed8', _dark: '#60a5fa' }
											: 'transparent',
										cursor: 'pointer',
										minWidth: '0',
										transitionProperty: 'background-color, border-color',
										transitionDuration: '150ms',
										_hover: {
											backgroundColor: 'note.stock',
										},
										_focusVisible: focusRing,
									})}
								>
									<span
										className={css({
											display: 'block',
											fontFamily: 'mono',
											fontSize: 'xs',
											letterSpacing: '0.08em',
											color: isSelected ? { base: '#1d4ed8', _dark: '#60a5fa' } : 'text.muted',
											marginBlockEnd: '1',
										})}
									>
										{`${String(index + 1).padStart(2, '0')} / ${work.year}`}
									</span>
									<strong
										lang="ja"
										className={css({
											display: 'block',
											fontFamily: 'sans',
											fontSize: { base: 'sm', lg: 'lg' },
											fontWeight: '700',
											lineHeight: '1.3',
											wordBreak: 'keep-all',
											overflowWrap: 'break-word',
										})}
									>
										{work.shortTitle}
									</strong>
									<span
										lang="ja"
										className={css({
											display: 'block',
											fontFamily: 'mono',
											fontSize: 'xs',
											color: 'text.muted',
											marginBlockStart: '1',
										})}
									>
										{work.roleJa}
									</span>
								</button>
							);
						})}
					</nav>

					<article
						aria-live="polite"
						data-testid="portfolio-explorer-panel"
						data-selected={selected.slug}
						className={css({ minWidth: '0' })}
					>
						<FieldPaper className={css({ padding: { base: '4', lg: '5' } })}>
							<Tape position="top-left" rotate={-5} width="68px" />
							<div
								className={css({
									backgroundColor: 'bg.subtle',
									borderWidth: '1px',
									borderStyle: 'solid',
									borderColor: 'note.grid',
									borderRadius: '2px',
									padding: '2',
									display: 'flex',
									alignItems: 'center',
									justifyContent: 'center',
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
										maxHeight: { base: '220px', lg: '330px' },
										objectFit: 'contain',
									})}
								/>
							</div>

							<div
								className={css({
									display: 'grid',
									gridTemplateColumns: { base: '1fr', sm: 'minmax(0, 7fr) minmax(0, 5fr)' },
									gap: '5',
									borderBlockStartWidth: '1px',
									borderBlockStartStyle: 'solid',
									borderBlockStartColor: 'border.subtle',
									paddingBlockStart: '4',
									marginBlockStart: '4',
									alignItems: 'start',
								})}
							>
								<div className={css({ minWidth: '0' })}>
									<div
										className={css({
											display: 'flex',
											alignItems: 'baseline',
											gap: '2',
											flexWrap: 'wrap',
										})}
									>
										<FigStamp fig={figLabel} />
										<MarginNote flag="reference" className={css({ fontSize: 'xs' })}>
											{selected.materialCaption}
										</MarginNote>
									</div>
									<h2
										lang="ja"
										className={css({
											margin: '0',
											marginBlockStart: '2',
											fontFamily: 'heading',
											fontSize: { base: 'xl', lg: '2xl' },
											fontWeight: '700',
											lineHeight: '1.25',
											wordBreak: 'keep-all',
											overflowWrap: 'anywhere',
											color: 'text.default',
										})}
									>
										{selected.title}
									</h2>
									<p
										lang="ja"
										className={css({
											margin: '0',
											marginBlockStart: '2',
											fontFamily: 'sans',
											fontSize: 'sm',
											lineHeight: '1.7',
											color: 'text.muted',
										})}
									>
										{selected.descriptionJa}
									</p>
								</div>

								<div
									className={css({
										minWidth: '0',
										display: 'flex',
										flexDirection: 'column',
										gap: '2',
										borderInlineStartWidth: { base: '0', sm: '1px' },
										borderInlineStartStyle: { base: 'none', sm: 'solid' },
										borderInlineStartColor: { base: 'none', sm: 'border.subtle' },
										paddingInlineStart: { base: '0', sm: '5' },
									})}
								>
									<dl
										className={css({
											margin: '0',
											display: 'grid',
											gridTemplateColumns: 'auto 1fr',
											columnGap: '3',
											rowGap: '1',
											fontSize: 'sm',
										})}
									>
										<dt
											className={css({ fontFamily: 'mono', fontSize: 'xs', color: 'text.muted' })}
										>
											本人の担当
										</dt>
										<dd
											lang="ja"
											className={css({ margin: '0', fontWeight: '600', color: 'text.default' })}
										>
											{selected.roleJa}
										</dd>
										<dt
											className={css({ fontFamily: 'mono', fontSize: 'xs', color: 'text.muted' })}
										>
											分類 / 年
										</dt>
										<dd className={css({ margin: '0', color: 'text.muted' })}>
											{`${selected.mediumJa} / ${selected.year}`}
										</dd>
										<dt
											className={css({ fontFamily: 'mono', fontSize: 'xs', color: 'text.muted' })}
										>
											実物を確認
										</dt>
										<dd lang="ja" className={css({ margin: '0', color: 'text.default' })}>
											{selected.evidenceSummaryJa}
										</dd>
									</dl>
									<div className={css({ marginBlockStart: '3' })}>
										<FieldActionLink
											href={`/portfolio/${selected.slug}`}
											variant="primary"
											data-testid="portfolio-explorer-detail-link"
										>
											作品の詳細を見る
										</FieldActionLink>
									</div>
								</div>
							</div>
						</FieldPaper>
					</article>
				</div>
			</Container>
		</section>
	);
}
