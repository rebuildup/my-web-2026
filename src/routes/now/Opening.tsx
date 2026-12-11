import type { ReactNode } from 'react';
import { css } from '../../../styled-system/css';
import { PageSection } from '../../editorial/primitives/blocks/PageSection.tsx';
import { CueTag, LeaderCountdown } from '../../editorial/screening';
import { NowProtagonist } from './FocusGrid.tsx';
import type { NowFocusItem } from './focus';

/**
 * NowHero — the `/now` Screening Room entry composition (Issue #1266,
 * proposal J).
 *
 * Compact 2-column dark cinema stage (`0.85fr 1.15fr` on `lg`):
 *   - Left column: `/now` cue, `<h1>` (`現在地 / Where I am now`),
 *     concise lead, summary, and the `いまの焦点` heading.
 *   - Right column: `NowProtagonist` (`my-web-2026` live screen +
 *     status + git facts + links) immediately visible inside the
 *     `1440×900` first view.
 */
export interface NowHeroProps {
	readonly title: string;
	readonly titleEn: string;
	readonly description: ReactNode;
	/** The scale sentence — rendered under the lead. */
	readonly summary?: ReactNode;
	/**
	 * The single protagonist — the first 主軸 focus record (or the
	 * first in-focus record when none declares 主軸). `undefined`
	 * when the focus selection is empty.
	 */
	readonly protagonist?: NowFocusItem;
	readonly today: string;
	readonly focusTitle: string;
	readonly focusTitleEn: string;
	readonly focusDescription: ReactNode;
}

export function NowHero({
	title,
	titleEn,
	description,
	summary,
	protagonist,
	today,
	focusTitle,
	focusTitleEn,
	focusDescription,
}: NowHeroProps) {
	return (
		<PageSection
			rhythm="hero"
			labelledBy="now-hero-title"
			className={css({
				backgroundColor: '#171322',
				color: '#ffffff',
				paddingBlockStart: { base: '6', lg: '10' },
				paddingBlockEnd: { base: '8', lg: '10' },
			})}
		>
			<div
				className={css({
					display: 'grid',
					gridTemplateColumns: { base: '1fr', lg: '0.85fr 1.15fr' },
					gap: { base: '6', lg: '10' },
					alignItems: 'start',
				})}
			>
				<div
					className={css({
						display: 'flex',
						flexDirection: 'column',
						gap: '4',
						minWidth: '0',
					})}
				>
					<p
						className={css({
							margin: '0',
							fontFamily: 'mono',
							fontSize: 'xs',
							letterSpacing: '0.14em',
							textTransform: 'uppercase',
							color: '#c5b6ff',
						})}
					>
						/now · Live Screening
					</p>
					<h1
						id="now-hero-title"
						className={css({
							margin: '0',
							fontFamily: 'heading',
							fontSize: { base: '2.25rem', lg: 'clamp(2.25rem, 3.2vw, 3rem)' },
							fontWeight: '700',
							lineHeight: '1.15',
							letterSpacing: '-0.03em',
							color: '#ffffff',
						})}
					>
						{title}
						<span
							className={css({
								display: 'block',
								marginBlockStart: '2',
								fontFamily: 'heading',
								fontSize: { base: 'lg', lg: 'xl' },
								fontWeight: '700',
								letterSpacing: '-0.015em',
								color: '#dfd6ff',
							})}
						>
							{titleEn}
						</span>
					</h1>
					<p
						lang="ja"
						className={css({
							margin: '0',
							fontFamily: 'sans',
							fontSize: 'md',
							lineHeight: '1.7',
							color: '#d2cadf',
							textWrap: 'pretty',
						})}
					>
						{description}
					</p>
					{summary ? (
						<div className={css({ color: '#c4bad9', '& p': { color: '#c4bad9' } })}>{summary}</div>
					) : null}
					{protagonist ? (
						<div
							className={css({
								marginBlockStart: '2',
								paddingBlockStart: '4',
								borderTopWidth: '1px',
								borderTopStyle: 'solid',
								borderTopColor: 'rgba(223, 214, 255, 0.16)',
							})}
						>
							<CueTag
								index={1}
								label="Now showing"
								timecodeSeed={21}
								surface="dark"
								className={css({ marginBlockEnd: '2' })}
							/>
							<h2
								id="now-focus-heading"
								className={css({
									margin: '0',
									fontFamily: 'heading',
									fontSize: 'xl',
									fontWeight: '700',
									lineHeight: '1.25',
									color: '#ffffff',
								})}
							>
								{focusTitle}{' '}
								<span
									className={css({
										fontFamily: 'mono',
										fontSize: 'xs',
										fontWeight: '600',
										letterSpacing: '0.08em',
										textTransform: 'uppercase',
										color: '#b7adc9',
									})}
								>
									/ {focusTitleEn}
								</span>
							</h2>
							<p
								lang="ja"
								className={css({
									margin: '0',
									marginBlockStart: '2',
									fontFamily: 'sans',
									fontSize: 'sm',
									lineHeight: '1.65',
									color: '#d2cadf',
								})}
							>
								{focusDescription}
							</p>
						</div>
					) : null}
					<LeaderCountdown
						seed={22}
						surface="dark"
						className={css({
							marginBlockStart: '2',
						})}
					/>
				</div>

				{protagonist ? (
					<div className={css({ minWidth: '0' })}>
						<NowProtagonist item={protagonist} today={today} surface="dark" />
					</div>
				) : null}
			</div>
		</PageSection>
	);
}
