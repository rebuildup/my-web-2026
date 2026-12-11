import { useState } from 'react';
import { css } from '../../../styled-system/css';
import { MaterialSymbol } from '../primitives/media/Symbol.tsx';
import { ARROW_FORWARD_PATH } from '../primitives/media/materialSymbolPaths.ts';
import { focusRing } from '../primitives/type/shared-styles.ts';
import type { CanonLeadRow } from './canon';
import { FilmPerforation } from './film';

/**
 * The Screening Room's programme explorer — the `/portfolio`
 * hero composition for proposal J (Issue #1266, goal §15).
 *
 * Distinct wide-cinema stage architecture:
 *   - Top / Center: full-width dark cinema stage (`#0e0b16` matte)
 *     presenting the selected artwork large and crisp above an
 *     integrated cinema bar (title, `担当 / 年`, description,
 *     `materialCaption`, and lavender `作品の詳細を見る →` CTA).
 *   - Bottom: 3-column horizontal filmstrip reel selector
 *     (`REEL 01` / `REEL 02` / `REEL 03`) with sprocket rails,
 *     compact thumbnail previews, `shortTitle`, and `roleJa`.
 *
 * The full filterable catalogue follows below via `PortfolioList`
 * with `hideHeroShowcase`.
 */
export function ScreeningExplorer({ works }: { works: readonly CanonLeadRow[] }) {
	const [selectedSlug, setSelectedSlug] = useState(works[0]?.slug ?? null);
	const selected = works.find((work) => work.slug === selectedSlug) ?? works[0];
	if (!selected) return null;

	return (
		<section
			aria-labelledby="portfolio-heading"
			data-testid="portfolio-screening-hero"
			className={css({
				backgroundColor: '#171322',
				color: '#ffffff',
				paddingBlockStart: { base: '4', lg: '6' },
				paddingBlockEnd: { base: '6', lg: '8' },
			})}
		>
			<div
				className={css({
					maxWidth: '1200px',
					marginInline: 'auto',
					paddingInline: { base: '3', sm: '5', lg: '6' },
					display: 'flex',
					flexDirection: 'column',
					gap: { base: '4', lg: '5' },
				})}
			>
				{/* Page title header inside the dark cinema stage (single h1 on /portfolio). */}
				<header
					className={css({
						display: 'flex',
						flexWrap: 'wrap',
						alignItems: 'baseline',
						justifyContent: 'space-between',
						gap: { base: '2', lg: '4' },
						borderBottomWidth: '1px',
						borderBottomStyle: 'solid',
						borderBottomColor: 'rgba(223, 214, 255, 0.16)',
						paddingBlockEnd: { base: '3', lg: '4' },
					})}
				>
					<div className={css({ minWidth: '0' })}>
						<p
							className={css({
								margin: '0',
								fontFamily: 'mono',
								fontSize: 'xs',
								letterSpacing: '0.16em',
								textTransform: 'uppercase',
								color: '#c5b6ff',
							})}
						>
							Portfolio · Selected Reel
						</p>
						<h1
							id="portfolio-heading"
							lang="ja"
							className={css({
								margin: '0',
								marginBlockStart: '1',
								fontFamily: 'heading',
								fontSize: { base: '1.75rem', sm: '2rem', lg: 'clamp(2.125rem, 3vw, 2.75rem)' },
								fontWeight: '700',
								lineHeight: '1.15',
								letterSpacing: '-0.03em',
								color: '#ffffff',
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
							fontSize: { base: 'xs', sm: 'sm', lg: 'md' },
							lineHeight: '1.5',
							color: '#d2cadf',
							maxWidth: '34rem',
						})}
					>
						ツールを動かす。映像を見る。Webの中を歩く。
					</p>
				</header>

				{/* Top / Center: full-width cinema screening stage. */}
				<article
					aria-live="polite"
					data-testid="portfolio-explorer-panel"
					data-selected={selected.slug}
					className={css({
						minWidth: '0',
						borderRadius: 'sm',
						borderWidth: '1px',
						borderStyle: 'solid',
						borderColor: 'rgba(223, 214, 255, 0.22)',
						backgroundColor: '#0e0b16',
						overflow: 'hidden',
						boxShadow: '0 20px 56px rgba(0, 0, 0, 0.45)',
					})}
				>
					{/* Dark cinema matte: large, crisp artwork centered at full stage width. */}
					<a
						href={`/portfolio/${selected.slug}`}
						aria-label={`${selected.title}の作品ページを見る`}
						className={css({
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'center',
							backgroundColor: '#0e0b16',
							padding: { base: '2.5', sm: '4', lg: '5' },
							minHeight: { base: '160px', sm: '240px', lg: '290px' },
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
								display: 'block',
								width: '100%',
								maxWidth: '920px',
								maxHeight: { base: '185px', sm: '260px', lg: '330px' },
								height: 'auto',
								objectFit: 'contain',
							})}
						/>
					</a>

					{/* Integrated cinema caption & CTA bar underneath the screen. */}
					<div
						className={css({
							display: 'flex',
							flexDirection: { base: 'column', md: 'row' },
							alignItems: { base: 'stretch', md: 'center' },
							justifyContent: 'space-between',
							gap: { base: '3', lg: '6' },
							paddingBlock: { base: '3', lg: '4' },
							paddingInline: { base: '3.5', sm: '5' },
							backgroundColor: '#1f1930',
							borderTopWidth: '1px',
							borderTopStyle: 'solid',
							borderTopColor: 'rgba(223, 214, 255, 0.16)',
						})}
					>
						<div
							className={css({
								display: 'flex',
								flexDirection: 'column',
								gap: '1',
								minWidth: '0',
								flex: '1 1 auto',
							})}
						>
							<div
								className={css({
									display: 'flex',
									flexWrap: 'wrap',
									alignItems: 'baseline',
									columnGap: '3',
									rowGap: '1',
								})}
							>
								<h2
									className={css({
										margin: '0',
										fontFamily: 'heading',
										fontSize: { base: 'lg', lg: '2xl' },
										fontWeight: '700',
										lineHeight: '1.2',
										color: '#ffffff',
									})}
								>
									{selected.title}
								</h2>
								<span
									className={css({
										fontFamily: 'mono',
										fontSize: 'xs',
										letterSpacing: '0.04em',
										color: '#dfd6ff',
										whiteSpace: 'nowrap',
									})}
								>
									{`担当: ${selected.roleJa} / ${selected.year}`}
								</span>
							</div>
							<p
								lang="ja"
								className={css({
									margin: '0',
									fontFamily: 'sans',
									fontSize: { base: 'xs', sm: 'sm' },
									lineHeight: '1.55',
									color: '#e4dff0',
								})}
							>
								{selected.descriptionJa}
							</p>
							<p
								className={css({
									margin: '0',
									fontFamily: 'mono',
									fontSize: 'xs',
									color: '#c4bad9',
								})}
							>
								{`${selected.materialCaption} · ${selected.mediumJa}`}
							</p>
						</div>

						<a
							href={`/portfolio/${selected.slug}`}
							data-testid="portfolio-explorer-detail-link"
							className={css({
								display: 'inline-flex',
								alignItems: 'center',
								justifyContent: 'center',
								gap: '2',
								paddingInline: '4',
								paddingBlock: '2.5',
								borderRadius: 'md',
								backgroundColor: '#dfd6ff',
								color: '#171322',
								fontFamily: 'sans',
								fontSize: 'sm',
								fontWeight: '700',
								textDecoration: 'none',
								whiteSpace: 'nowrap',
								flexShrink: '0',
								transition: 'background-color 140ms ease',
								_hover: { backgroundColor: '#eee8ff', color: '#171322' },
								_focusVisible: focusRing,
							})}
						>
							<span>作品の詳細を見る</span>
							<MaterialSymbol d={ARROW_FORWARD_PATH} size={16} />
						</a>
					</div>
				</article>

				{/* Bottom: 3-column horizontal filmstrip reel selector. */}
				<div
					className={css({
						borderRadius: 'sm',
						borderWidth: '1px',
						borderStyle: 'solid',
						borderColor: 'rgba(223, 214, 255, 0.16)',
						backgroundColor: '#120e1d',
						overflow: 'hidden',
					})}
				>
					<FilmPerforation
						className={css({
							display: 'block',
							width: '100%',
							height: '8px',
							color: '#dfd6ff',
							opacity: '0.28',
						})}
					/>
					<nav
						aria-label="代表作品を選ぶ"
						className={css({
							display: 'grid',
							gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
							gap: { base: '1.5', sm: '3' },
							paddingBlock: { base: '1.5', sm: '2.5' },
							paddingInline: { base: '1.5', sm: '3' },
						})}
					>
						{works.map((work, index) => {
							const active = work.slug === selected.slug;
							return (
								<button
									key={work.slug}
									type="button"
									aria-pressed={active}
									data-testid="portfolio-explorer-choice"
									data-slug={work.slug}
									onClick={() => setSelectedSlug(work.slug)}
									className={css({
										display: 'flex',
										flexDirection: { base: 'column', md: 'row' },
										alignItems: { base: 'stretch', md: 'center' },
										gap: { base: '1.5', md: '3' },
										backgroundColor: active ? 'rgba(223, 214, 255, 0.14)' : '#191426',
										borderWidth: '1px',
										borderStyle: 'solid',
										borderColor: active ? '#dfd6ff' : 'rgba(223, 214, 255, 0.14)',
										borderTopWidth: '3px',
										borderTopColor: active ? '#dfd6ff' : 'transparent',
										borderRadius: 'xs',
										color: active ? '#ffffff' : '#d2cadf',
										textAlign: 'left',
										paddingBlock: { base: '1.5', sm: '2' },
										paddingInline: { base: '1.5', sm: '2.5' },
										cursor: 'pointer',
										minWidth: '0',
										transition: 'background-color 140ms ease, border-color 140ms ease',
										_hover: {
											backgroundColor: active
												? 'rgba(223, 214, 255, 0.18)'
												: 'rgba(223, 214, 255, 0.08)',
											borderColor: active ? '#dfd6ff' : 'rgba(223, 214, 255, 0.34)',
											color: '#ffffff',
										},
										_focusVisible: focusRing,
									})}
								>
									<img
										src={work.coverUrl}
										alt=""
										aria-hidden="true"
										width={work.coverWidth ?? undefined}
										height={work.coverHeight ?? undefined}
										loading="eager"
										decoding="async"
										className={css({
											display: 'block',
											width: { base: '100%', md: '88px' },
											height: { base: '44px', sm: '56px', md: '54px' },
											objectFit: 'cover',
											borderRadius: 'xs',
											backgroundColor: '#0e0b16',
											flexShrink: '0',
										})}
									/>
									<span className={css({ display: 'block', minWidth: '0', flex: '1 1 auto' })}>
										<span
											className={css({
												display: 'flex',
												alignItems: 'center',
												justifyContent: 'space-between',
												gap: '2',
												fontFamily: 'mono',
												fontSize: { base: '0.625rem', sm: 'xs' },
												letterSpacing: '0.1em',
												color: active ? '#dfd6ff' : '#c4bad9',
											})}
										>
											<span>{`REEL 0${index + 1}`}</span>
											<span className={css({ display: { base: 'none', sm: 'inline' } })}>
												{work.year}
											</span>
										</span>
										<strong
											className={css({
												display: 'block',
												marginBlockStart: '0.5',
												fontFamily: 'heading',
												fontSize: { base: '0.6875rem', sm: 'sm', lg: 'md' },
												fontWeight: '700',
												lineHeight: '1.25',
												letterSpacing: { base: '-0.03em', sm: '0' },
												whiteSpace: 'nowrap',
												overflow: 'hidden',
												textOverflow: 'ellipsis',
												color: active ? '#ffffff' : '#f4f1fb',
											})}
										>
											{work.shortTitle}
										</strong>
										<span
											className={css({
												display: { base: 'none', sm: 'block' },
												marginBlockStart: '0.5',
												fontFamily: 'sans',
												fontSize: 'xs',
												whiteSpace: 'nowrap',
												overflow: 'hidden',
												textOverflow: 'ellipsis',
												color: active ? '#e4dff0' : '#c4bad9',
											})}
										>
											{work.roleJa}
										</span>
									</span>
								</button>
							);
						})}
					</nav>
					<FilmPerforation
						className={css({
							display: 'block',
							width: '100%',
							height: '8px',
							color: '#dfd6ff',
							opacity: '0.28',
						})}
					/>
				</div>
			</div>
		</section>
	);
}
