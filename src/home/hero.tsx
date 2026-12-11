import { css, cx } from '../../styled-system/css';
import { PageSection } from '../editorial/primitives/blocks/PageSection.tsx';
import { MaterialSymbol } from '../editorial/primitives/media/Symbol.tsx';
import { ARROW_FORWARD_PATH } from '../editorial/primitives/media/materialSymbolPaths.ts';
import { focusRing } from '../editorial/primitives/type/shared-styles.ts';
import { PinnedArtifact } from '../editorial/workshop/artifact.tsx';
import { CANON_IDENTITY, CANON_LEAD_WORKS } from '../editorial/workshop/canon';
import {
	workshopPrimaryActionClassName,
	workshopSecondaryActionClassName,
} from '../editorial/workshop/devices.tsx';
import { WORKSHOP_INK_REBINDS } from '../editorial/workshop/ink';
import { SiteMark } from '../editorial/workshop/site-mark.tsx';
import { BenchLayer, BenchSurface, WorkshopStage } from '../editorial/workshop/surfaces/stage.tsx';

/**
 * Hero — Proposal L (WORKSHOP FLOOR) Home entry (Issue #1266, goal §15).
 *
 * Built on the locked §15 canon (`CANON_IDENTITY` + `CANON_LEAD_WORKS`:
 * MultiSlicer → 宇部高専祭ウェブサイト2025 → 青春コンプレックス) inside
 * L's signature 3-depth `WorkshopStage` / `BenchLayer` scroll-camera
 * diorama (`--ws-cam`).
 *
 * Layout:
 *   - Clean warm workshop header row inside the stage:
 *       left  = `SiteMark` + `木村友亮 / samuido` + single `<h1>`
 *               `ソフトウェアと / 映像・デザイン。`
 *       right = intro copy + deep workshop green `#1f5a47` primary CTA
 *               (`作品一覧へ`) + `About` secondary button
 *   - 3 canonical works laid out as distinct physical workbench plates:
 *       left  (mid depth)   = large `MultiSlicer` lead plate with
 *                             `1000×580` artwork, `2025 / 担当 プラグイン開発`,
 *                             1-line summary, and explicit `MultiSlicerを見る` CTA
 *       right (front depth) = stacked offset plates: tilted yellow
 *                             `宇部高専祭ウェブサイト2025` ticket plate above
 *                             square-framed `青春コンプレックス` MV plate
 *   - Bench edge rail: quiet domain pointers leading straight into the
 *     three canonical disciplines without duplicating the floating Melty
 *     companion.
 *
 * Motion: `WorkshopStage` writes `--ws-cam` only on fine pointers when
 * `prefers-reduced-motion` is not set; resting (`--ws-cam: 0`) is the
 * complete composed bench.
 */

export interface HomeHeroWork {
	readonly slug: string;
	readonly title: string;
	readonly meta: string | null;
	readonly roleJa?: string;
	readonly year?: string;
	readonly mediumJa?: string;
	readonly descriptionJa?: string;
	readonly materialCaption?: string;
	readonly coverUrl: string;
	readonly coverAlt: string;
	readonly coverWidth: number | null;
	readonly coverHeight: number | null;
}

const DEFAULT_HERO_WORKS: readonly HomeHeroWork[] = CANON_LEAD_WORKS.map((work) => ({
	slug: work.slug,
	title: work.title,
	meta: `${work.year} / 担当 ${work.roleJa}`,
	roleJa: work.roleJa,
	year: work.year,
	mediumJa: work.mediumJa,
	descriptionJa: work.descriptionJa,
	materialCaption: work.material.caption,
	coverUrl: work.material.src,
	coverAlt: work.material.alt,
	coverWidth: work.material.width,
	coverHeight: work.material.height,
}));

function LeadWorkPlate({ work }: { work: HomeHeroWork }) {
	const metaLine = work.year && work.roleJa ? `${work.year} / 担当 ${work.roleJa}` : work.meta;
	return (
		<PinnedArtifact
			fastener="clip"
			tone="paper"
			tilt={-0.6}
			className={css({
				height: '100%',
				display: 'flex',
				flexDirection: 'column',
				justifyContent: 'space-between',
				gap: '4',
			})}
		>
			<div className={css({ display: 'flex', flexDirection: 'column', gap: '3', minWidth: '0' })}>
				<a
					href={`/portfolio/${work.slug}`}
					aria-label={`${work.title} の詳細を見る`}
					className={css({
						display: 'block',
						borderRadius: '2px',
						overflow: 'hidden',
						backgroundColor: 'bg.subtle',
						_focusVisible: focusRing,
					})}
				>
					<img
						src={work.coverUrl}
						alt={work.coverAlt}
						width={work.coverWidth ?? 1000}
						height={work.coverHeight ?? 580}
						loading="eager"
						decoding="async"
						className={css({
							display: 'block',
							width: '100%',
							height: 'auto',
							aspectRatio: '1000 / 580',
							objectFit: 'cover',
						})}
					/>
				</a>
				<div
					className={css({ display: 'flex', flexDirection: 'column', gap: '1.5', minWidth: '0' })}
				>
					{metaLine ? (
						<p
							className={css({
								margin: '0',
								fontFamily: 'mono',
								fontSize: 'xs',
								letterSpacing: '0.04em',
								color: 'text.muted',
							})}
						>
							{metaLine}
						</p>
					) : null}
					<h2
						className={css({
							margin: '0',
							fontFamily: 'heading',
							fontSize: { base: 'xl', lg: '2xl' },
							fontWeight: '700',
							lineHeight: '1.2',
							letterSpacing: '-0.015em',
							color: 'text.default',
							wordBreak: 'keep-all',
							overflowWrap: 'break-word',
						})}
					>
						{work.title}
					</h2>
					{work.descriptionJa ? (
						<p
							lang="ja"
							className={css({
								margin: '0',
								fontFamily: 'sans',
								fontSize: 'sm',
								lineHeight: '1.6',
								color: 'text.default',
							})}
						>
							{work.descriptionJa}
						</p>
					) : null}
				</div>
			</div>
			<div
				className={css({
					display: 'flex',
					flexWrap: 'wrap',
					alignItems: 'center',
					justifyContent: 'space-between',
					gap: '3',
					paddingBlockStart: '2',
					borderTopWidth: '1px',
					borderTopStyle: 'solid',
					borderTopColor: 'border.subtle',
				})}
			>
				{work.materialCaption ? (
					<span
						className={css({
							fontFamily: 'mono',
							fontSize: 'xs',
							color: 'text.muted',
						})}
					>
						{work.materialCaption}
					</span>
				) : (
					<span />
				)}
				<a
					href={`/portfolio/${work.slug}`}
					data-testid="home-hero-work"
					data-slug={work.slug}
					className={workshopPrimaryActionClassName}
				>
					<span>{`${work.title}を見る`}</span>
					<MaterialSymbol d={ARROW_FORWARD_PATH} size={16} />
				</a>
			</div>
		</PinnedArtifact>
	);
}

function TicketWorkPlate({ work }: { work: HomeHeroWork }) {
	const metaLine = work.roleJa && work.year ? `${work.roleJa} / ${work.year}` : work.meta;
	return (
		<a
			href={`/portfolio/${work.slug}`}
			data-testid="home-hero-work"
			data-slug={work.slug}
			className={css({
				display: 'block',
				minWidth: '0',
				color: 'inherit',
				textDecoration: 'none',
				_focusVisible: focusRing,
			})}
		>
			<PinnedArtifact fastener="tape" edge="top-right" tone="paperShade" tilt={1.1}>
				<div className={css({ display: 'flex', flexDirection: 'column', gap: '3', minWidth: '0' })}>
					<div
						className={css({
							borderRadius: '2px',
							overflow: 'hidden',
							backgroundColor: 'bg.subtle',
						})}
					>
						<img
							src={work.coverUrl}
							alt={work.coverAlt}
							width={work.coverWidth ?? 1034}
							height={work.coverHeight ?? 566}
							loading="eager"
							decoding="async"
							className={css({
								display: 'block',
								width: '100%',
								height: 'auto',
								aspectRatio: '1034 / 566',
								objectFit: 'cover',
							})}
						/>
					</div>
					<div
						className={css({ display: 'flex', flexDirection: 'column', gap: '1', minWidth: '0' })}
					>
						<h2
							lang="ja"
							className={css({
								margin: '0',
								fontFamily: 'heading',
								fontSize: { base: 'md', lg: 'lg' },
								fontWeight: '700',
								lineHeight: '1.3',
								color: 'text.default',
								wordBreak: 'keep-all',
								overflowWrap: 'break-word',
							})}
						>
							{work.title}
						</h2>
						{metaLine ? (
							<p
								className={css({
									margin: '0',
									fontFamily: 'mono',
									fontSize: 'xs',
									color: 'text.muted',
								})}
							>
								{metaLine}
							</p>
						) : null}
					</div>
				</div>
			</PinnedArtifact>
		</a>
	);
}

function MusicVideoWorkPlate({ work }: { work: HomeHeroWork }) {
	const metaLine = work.roleJa && work.year ? `${work.roleJa} / ${work.year}` : work.meta;
	return (
		<a
			href={`/portfolio/${work.slug}`}
			data-testid="home-hero-work"
			data-slug={work.slug}
			className={css({
				display: 'block',
				minWidth: '0',
				color: 'inherit',
				textDecoration: 'none',
				_focusVisible: focusRing,
			})}
		>
			<PinnedArtifact fastener="pin" tone="paper" tilt={-0.8}>
				<div
					className={css({
						display: 'grid',
						gridTemplateColumns: { base: '84px minmax(0, 1fr)', sm: '104px minmax(0, 1fr)' },
						gap: '4',
						alignItems: 'center',
					})}
				>
					<div
						className={css({
							borderRadius: '2px',
							overflow: 'hidden',
							backgroundColor: 'bg.subtle',
							aspectRatio: '1 / 1',
						})}
					>
						<img
							src={work.coverUrl}
							alt={work.coverAlt}
							width={work.coverWidth ?? 1200}
							height={work.coverHeight ?? 1200}
							loading="eager"
							decoding="async"
							className={css({
								display: 'block',
								width: '100%',
								height: '100%',
								objectFit: 'cover',
							})}
						/>
					</div>
					<div
						className={css({ display: 'flex', flexDirection: 'column', gap: '1.5', minWidth: '0' })}
					>
						<h2
							lang="ja"
							className={css({
								margin: '0',
								fontFamily: 'heading',
								fontSize: { base: 'md', lg: 'lg' },
								fontWeight: '700',
								lineHeight: '1.3',
								color: 'text.default',
								wordBreak: 'keep-all',
								overflowWrap: 'break-word',
							})}
						>
							{work.title}
						</h2>
						{metaLine ? (
							<p
								className={css({
									margin: '0',
									fontFamily: 'mono',
									fontSize: 'xs',
									color: 'text.muted',
								})}
							>
								{metaLine}
							</p>
						) : null}
						{work.descriptionJa ? (
							<p
								lang="ja"
								className={css({
									margin: '0',
									fontFamily: 'sans',
									fontSize: 'xs',
									lineHeight: '1.5',
									color: 'text.muted',
								})}
							>
								{work.descriptionJa}
							</p>
						) : null}
					</div>
				</div>
			</PinnedArtifact>
		</a>
	);
}

export function Hero({ works }: { works?: readonly HomeHeroWork[] }) {
	const displayWorks = works && works.length > 0 ? works : DEFAULT_HERO_WORKS;
	const [lead, second, third] = displayWorks;

	return (
		<PageSection
			labelledBy="hero-title"
			rhythm="hero"
			hero="statement"
			name="hero"
			testId="home-hero"
			className={css({
				paddingBlockStart: { base: '4', lg: '6' },
				paddingBlockEnd: { base: '16', lg: '8' },
				overflowX: 'clip',
			})}
		>
			<WorkshopStage
				testId="home-hero-stage"
				style={WORKSHOP_INK_REBINDS}
				className={css({
					borderRadius: 'lg',
					backgroundColor: { base: '#ebe5d8', _dark: '#1d1a16' },
					borderWidth: '1px',
					borderStyle: 'solid',
					borderColor: 'border.subtle',
					padding: { base: '4', md: '6', lg: '6' },
				})}
			>
				{/* Back layer — warm recessed timber bench floor under the plates. */}
				<BenchLayer depth="back" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
					<BenchSurface className={css({ opacity: { base: '0.22', _dark: '0.32' } })} />
				</BenchLayer>

				{/* Mid layer — workshop header row (identity, h1, intro, CTAs). */}
				<BenchLayer depth="mid">
					<header
						className={css({
							display: 'grid',
							gridTemplateColumns: { base: '1fr', lg: 'minmax(0, 1.15fr) minmax(0, 0.85fr)' },
							gap: { base: '4', lg: '6' },
							alignItems: 'end',
							paddingBlockEnd: { base: '4', lg: '5' },
							borderBottomWidth: '1px',
							borderBottomStyle: 'solid',
							borderBottomColor: 'border.subtle',
						})}
					>
						<div className={css({ minWidth: '0' })}>
							<div
								className={css({
									display: 'inline-flex',
									alignItems: 'center',
									gap: '2.5',
									marginBlockEnd: '2',
								})}
							>
								<SiteMark className={css({ height: '7', width: 'auto', flexShrink: '0' })} />
								<span
									lang="ja"
									className={css({
										fontFamily: 'mono',
										fontSize: 'sm',
										fontWeight: '600',
										letterSpacing: '0.03em',
										color: 'text.default',
									})}
								>
									{CANON_IDENTITY.name}
								</span>
							</div>
							<h1
								id="hero-title"
								lang="ja"
								data-testid="home-hero-lead"
								className={css({
									margin: '0',
									fontFamily: 'heading',
									fontSize: 'clamp(1.85rem, 3.4vw, 3rem)',
									fontWeight: '700',
									lineHeight: '1.16',
									letterSpacing: '-0.025em',
									color: 'text.default',
									wordBreak: 'keep-all',
								})}
							>
								<span className={css({ display: 'block' })}>{CANON_IDENTITY.headlineTop}</span>
								<span className={css({ display: 'block' })}>{CANON_IDENTITY.headlineBottom}</span>
							</h1>
						</div>

						<div
							className={css({ display: 'flex', flexDirection: 'column', gap: '4', minWidth: '0' })}
						>
							<p
								lang="ja"
								className={css({
									margin: '0',
									fontFamily: 'sans',
									fontSize: 'md',
									lineHeight: '1.65',
									color: 'text.default',
									textWrap: 'pretty',
								})}
							>
								{CANON_IDENTITY.introTop}
								{CANON_IDENTITY.introBottom}
							</p>
							<div
								className={css({
									display: 'flex',
									flexWrap: 'wrap',
									gap: '3',
									alignItems: 'center',
								})}
							>
								<a
									href="/portfolio"
									data-testid="home-hero-portfolio"
									className={workshopPrimaryActionClassName}
								>
									<span>作品一覧へ</span>
									<MaterialSymbol d={ARROW_FORWARD_PATH} size={16} />
								</a>
								<a
									href="/about"
									data-testid="home-hero-about"
									className={workshopSecondaryActionClassName}
								>
									About
								</a>
							</div>
						</div>
					</header>
				</BenchLayer>

				{/* The 3 canonical works laid out as physical workbench plates across mid + front parallax depths */}
				{lead ? (
					<div
						data-testid="home-hero-works"
						className={css({
							position: 'relative',
							display: 'grid',
							gridTemplateColumns: { base: '1fr', lg: 'minmax(0, 1.32fr) minmax(0, 1fr)' },
							gap: { base: '4', lg: '5' },
							alignItems: 'stretch',
							marginBlockStart: { base: '4', lg: '5' },
						})}
					>
						<BenchLayer depth="mid" className={css({ minWidth: '0' })}>
							<LeadWorkPlate work={lead} />
						</BenchLayer>
						{second || third ? (
							<BenchLayer
								depth="front"
								className={css({
									display: 'flex',
									flexDirection: 'column',
									justifyContent: 'space-between',
									gap: '4',
									minWidth: '0',
								})}
							>
								{second ? <TicketWorkPlate work={second} /> : null}
								{third ? <MusicVideoWorkPlate work={third} /> : null}
							</BenchLayer>
						) : null}
					</div>
				) : null}

				{/* Quiet domain strip on the bench edge */}
				<BenchLayer depth="mid">
					<div
						className={css({
							display: 'flex',
							flexWrap: 'wrap',
							alignItems: 'center',
							justifyContent: 'space-between',
							gap: '4',
							marginBlockStart: { base: '4', lg: '5' },
							paddingBlockStart: '3',
							borderTopWidth: '1px',
							borderTopStyle: 'solid',
							borderTopColor: 'border.subtle',
						})}
					>
						<nav
							aria-label="制作分野"
							className={css({ display: 'flex', flexWrap: 'wrap', gap: '2.5' })}
						>
							{CANON_IDENTITY.domains.map((domain) => (
								<a
									key={domain.slug}
									href={`/portfolio/${domain.slug}`}
									className={cx(
										css({
											display: 'inline-flex',
											alignItems: 'center',
											gap: '1.5',
											paddingBlock: '1.5',
											paddingInline: '3',
											borderRadius: 'full',
											backgroundColor: 'workshop.paper',
											borderWidth: '1px',
											borderStyle: 'solid',
											borderColor: 'border.subtle',
											fontFamily: 'sans',
											fontSize: 'xs',
											fontWeight: '600',
											color: 'text.default',
											textDecoration: 'none',
											_hover: { backgroundColor: 'workshop.paperShade' },
											_focusVisible: focusRing,
										}),
									)}
								>
									<span>{domain.label}</span>
									<span aria-hidden="true">→</span>
								</a>
							))}
						</nav>
					</div>
				</BenchLayer>
			</WorkshopStage>
		</PageSection>
	);
}
