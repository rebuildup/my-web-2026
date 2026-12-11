import { css, cx } from '../../../styled-system/css';
import { PageSection } from '../../editorial/primitives/blocks/PageSection.tsx';
import { SectionHeading } from '../../editorial/primitives/blocks/SectionHeading.tsx';
import { SkipLink } from '../../editorial/primitives/blocks/SkipLink.tsx';
import { Badge } from '../../editorial/primitives/controls/Badge.tsx';
import { Panel } from '../../editorial/primitives/feedback/Panel.tsx';
import { StateMark } from '../../editorial/primitives/feedback/StateMark.tsx';
import { TextLink } from '../../editorial/primitives/feedback/TextLink.tsx';
import { Cluster, Stack, listResetClassName } from '../../editorial/primitives/layout/Flow.tsx';
import { Grid, GridItem } from '../../editorial/primitives/layout/Grid.tsx';
import {
	bodySansMdReset,
	eyebrowMonoXs,
	focusRing,
	ledeSansLg,
	noteMonoSm,
	noteSansSmBare,
	pageTitle,
} from '../../editorial/primitives/type/shared-styles.ts';
import { CueTag, FilmFramePlate, SceneBreak, TimecodeChip } from '../../editorial/screening';
import {
	COMMISSION_REQUIREMENTS,
	COMMISSION_SERVICE_GROUPS,
	COMMISSION_SOFTWARE,
	COMMISSION_STEPS,
	type CommissionExemplar,
	type CommissionService,
} from './logic.ts';

/**
 * The hairline box the outlined callouts share (requirements
 * checklist well, contact note): `Panel variant="plain"` owns the
 * surface decision, this owns only the border the plain variant does
 * not draw.
 */
const hairlineBox = css({
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.subtle',
});

/**
 * `/commission` page composition (Issue #390; status contract per
 * the parked spikes #368 / #369).
 *
 * The page is honest about intake state first: the commission mode
 * is `parked` in the approved `/about` narrative, so the status
 * notice renders ABOVE the service descriptions and there is no
 * form, no price list and no "request now" affordance anywhere on
 * the page. Everything below the notice is informational — what
 * the service covers and what a request would need — ported from
 * the predecessor site's commission pages.
 */
export function CommissionPage() {
	return (
		<>
			<SkipLink />
			<PageSection rhythm="hero" hero="statement" labelledBy="commission-hero-title">
				<span className={css(noteMonoSm)}>my-web-2026 · /commission</span>
				<h1 id="commission-hero-title" lang="ja" className={css(pageTitle)}>
					制作依頼 / Commission
				</h1>
				<p lang="ja" className={css(ledeSansLg)}>
					Web 開発・アプリケーション開発・映像制作の依頼についての案内です。
				</p>
				{/* Issue #1298 — the entry names the three service
				    domains up front so the suspended-intake notice below
				    reads as "this scope, currently paused" rather than a
				    dead end for a hiring visitor. */}
				{/* Issue #1266 design-fix round 2 (g01) — the scope badges
				    moved INSIDE the status panel: the notice and the
				    scope it suspends are one fact ("this scope, currently
				    paused"), and two stacked blocks used to read as a
				    teaser plus a repeated panel. */}
				{/* Issue #1266 design-fix — the suspended-intake notice is
				    the page's protagonist, so the FULL status panel lives
				    in the hero itself: the parked fact is why the page
				    exists, and a one-line teaser above a repeated panel
				    one section down was the audit's dedupe finding. The
				    `commission-status-heading` id stays on the panel's
				    heading so the section anchor contract holds. */}
				{/* Issue #1266 round-27 (g01) — the suspended intake is
				    the page's STRONGEST claim, so the notice is no
				    longer a hairline surface card: it is the ink
				    plate itself (`variant="inverse"`, the same black
				    the PRIVATE SCREENING band and the scene breaks
				    carry), spanning the hero at display-adjacent
				    size. A requester cannot mistake it for fine
				    print — the pause IS the page. */}
				<Panel
					variant="inverse"
					padding="16"
					radius="md"
					data-testid="commission-status"
					className={css({
						margin: '0',
						marginBlockStart: '8',
						maxWidth: '56rem',
					})}
				>
					<h2
						id="commission-status-heading"
						className={css({
							margin: '0',
							fontFamily: 'mono',
							fontSize: 'xs',
							letterSpacing: '0.14em',
							textTransform: 'uppercase',
							color: 'text.muted',
						})}
					>
						Notice — 受付状況 / Intake status
					</h2>
					{/* The suspended scope, declared inside the notice it
					    belongs to — the three domains the badges used to
					    float above the panel as a separate block. */}
					<Cluster gap="2" className={css({ marginBlockStart: '6' })}>
						{/* `tone="accent"` — the panel is `variant="inverse"`,
						    where the neutral recipe's `bg.subtle`/`text.muted`
						    pair flips to sunken-plate + inverse-ink (axe
						    1.22:1). The accent recipe is the tone contract's
						    guaranteed inverse-safe pairing. */}
						<Badge tone="accent">Web 開発</Badge>
						<Badge tone="accent">アプリケーション開発</Badge>
						<Badge tone="accent">映像制作</Badge>
					</Cluster>
					<p
						lang="ja"
						className={css({
							display: 'flex',
							alignItems: 'center',
							gap: '4',
							margin: '0',
							marginBlockStart: '6',
							fontFamily: 'sans',
							fontSize: { base: 'xl', lg: '3xl' },
							fontWeight: '800',
							lineHeight: '1.3',
							letterSpacing: '-0.01em',
							color: 'text.default',
						})}
					>
						<StateMark kind="degraded" size="md" />
						現在、制作依頼の受付は休止しています。
					</p>
					<p
						lang="ja"
						className={css({
							margin: '0',
							marginBlockStart: '6',
							fontFamily: 'sans',
							fontSize: 'md',
							lineHeight: '1.7',
							color: 'text.muted',
							maxWidth: '44rem',
						})}
					>
						以下は依頼内容の案内です。受付を再開した場合は、このページと
						<TextLink href="/contact">/contact</TextLink>
						の掲載 channel でお知らせします。休止中のため、依頼フォームや料金表は公開していません。
						依頼を検討する際の実績は
						<TextLink href="/portfolio">/portfolio</TextLink>
						で確認できます。
					</p>
				</Panel>
			</PageSection>
			<main id="main">
				{/* Issue #1266 design-fix round 2 (g01) — the eye flow is
				    scope → process → prepare-and-reach → credits: the
				    service repertoire leads with its deliverable
				    exemplars, the request flow reads as a connected
				    spine, the estimate inputs and the post-reopening
				    route share one section (they are one decision),
				    and the software credits roll LAST as the page's
				    end-credit. */}
				<ServicesSection />
				{/* Issue #1266 design-fix round 5 (g01) — the request
				    procedure is a new ACT, not another section of the
				    repertoire: a scene band marks the changeover from
				    "the works on show" to "how to ask for one", the
				    same 場面転換 grammar /about and /now already use. */}
				<SceneBreak scene={2} label="Request flow" timecodeSeed={97} />
				<ProcessSection />
				<AskSection />
				<SoftwareSection />
			</main>
		</>
	);
}

/**
 * Issue #1266 round-3 (g01) — the two offering families no longer
 * sit on competing classification fields (the cyan / magenta split
 * read as two different sites). Both panels take the same neutral
 * `surface` plate with a hairline, and the cinema language moves
 * to the exemplar strip: each group's delivered works run inside
 * the shared inverse band — the same black the marquee and the
 * scene breaks carry — so development and video read as two
 * reels of ONE screening room.
 */
/**
 * Issue #1266 round-4 (g01) — the repertoire answers 「どんな仕事を
 * 頼めるか」 with the DELIVERED WORK first, not the service list:
 * each domain band leads with its representative work at
 * exhibition scale and the request scope (what can actually be
 * asked for) in the adjacent rail, so the reader sees the artifact
 * and the ask in one glance. The remaining exemplars drop to a
 * supplement strip underneath — still on the page, no longer
 * competing with the lead.
 */
function ServicesSection() {
	// Issue #1298 — the services grid is the page's substance, so it
	// takes the deliberate `feature` beat; the uniform body/body/body
	// rhythm was the audit's 「text-only, no 緩急」 finding.
	return (
		<PageSection labelledBy="commission-services-heading" separator rhythm="feature">
			<CueTag
				index={1}
				label="Repertoire"
				timecodeSeed={93}
				className={css({ marginBlockEnd: '4' })}
			/>
			<SectionHeading
				id="commission-services-heading"
				eyebrow="01 — Services"
				title="依頼できる内容"
				titleEn="What can be requested"
				/* Issue #1266 round-27 (g01) — the repertoire is the
				   SUSPENDED scope's preview, not an open menu: the
				   description says the exemplars are the samples a
				   requester would bring to a post-reopening
				   consultation, so the black pause notice above and
				   the works below read as one argument. */
				description="受付再開後に相談できる内容の見本です。実績画像と依頼できる範囲を対応させて掲載しています。"
			/>
			<Stack gap="10" className={css({ marginBlockStart: '10' })}>
				{COMMISSION_SERVICE_GROUPS.map((group) => (
					<ServiceBand key={group.id} group={group} />
				))}
			</Stack>
			{/* Issue #1266 round-23 (g01) — the repertoire hands off to
			    the request flow in place: once an exemplar has answered
			    「何を相談できるか」, the next act is one anchor away
			    instead of a scroll back up to the scene break. */}
			<div className={css({ marginBlockStart: '8', display: 'flex', justifyContent: 'flex-end' })}>
				<TextLink href="#commission-process-heading">依頼の流れを見る</TextLink>
			</div>
		</PageSection>
	);
}

/**
 * One exemplar still at reference scale — the delivered work itself.
 * `contain`, never `cover`: a still is a reference frame, so the
 * WHOLE image — text inside it included — must stay visible (the
 * MultiSlicer cover-crop defect, round-5 g01).
 */
function ExemplarThumb({ exemplar }: { exemplar: CommissionExemplar }) {
	return (
		<a
			href={exemplar.href}
			className={css({
				display: 'flex',
				flexDirection: 'column',
				gap: '2',
				flex: '1 1 12rem',
				maxWidth: '22rem',
				minWidth: '0',
				color: 'inherit',
				textDecoration: 'none',
				_focusVisible: focusRing,
			})}
		>
			<span
				className={css({
					display: 'block',
					aspectRatio: '4 / 3',
					overflow: 'hidden',
					backgroundColor: 'bg.canvas',
					borderWidth: '1px',
					borderStyle: 'solid',
					borderColor: 'border.subtle',
					borderRadius: 'sm',
				})}
			>
				<img
					src={exemplar.src}
					alt={exemplar.alt}
					loading="lazy"
					decoding="async"
					className={css({
						display: 'block',
						width: '100%',
						height: '100%',
						objectFit: 'contain',
					})}
				/>
			</span>
			<span
				className={css({
					fontFamily: 'sans',
					fontSize: 'sm',
					fontWeight: '600',
					color: 'text.default',
					_hover: { textDecoration: 'underline' },
				})}
			>
				{exemplar.title}
			</span>
		</a>
	);
}

/**
 * The request scope itself — the askable service's title plus its
 * items or description, set at READABLE size beside the exemplar
 * (Issue #1266 round-24, g01): a real list, not the joined
 * `a / b / c` line the round-23 review still read as fine print.
 */
function ServiceScopeText({ service }: { service: CommissionService }) {
	return (
		<div className={css({ minWidth: '0' })}>
			<div
				className={css({
					fontFamily: 'sans',
					fontSize: 'xl',
					fontWeight: '700',
					lineHeight: '1.3',
					color: 'text.default',
				})}
			>
				{service.title}
			</div>
			{service.items ? (
				<ul
					className={cx(
						listResetClassName,
						css({
							margin: '0',
							marginBlockStart: '3',
							display: 'flex',
							flexDirection: 'column',
							gap: '1',
						}),
					)}
				>
					{service.items.map((item) => (
						<li
							key={item}
							className={css({
								fontFamily: 'sans',
								fontSize: 'md',
								lineHeight: '1.8',
								color: 'text.muted',
							})}
						>
							{item}
						</li>
					))}
				</ul>
			) : service.description ? (
				<p
					className={css({
						margin: '0',
						marginBlockStart: '3',
						fontFamily: 'sans',
						fontSize: 'md',
						lineHeight: '1.7',
						color: 'text.muted',
					})}
				>
					{service.description}
				</p>
			) : null}
		</div>
	);
}

/**
 * One exemplar at EXHIBITION scale (Issue #1266 round-24, g01) — the
 * delivered work is the domain section's dominant visual, so the
 * still renders at the figure column's full width at its natural
 * aspect (the card assets are ~16:9; `height: auto` keeps every
 * pixel, `contain`-equivalent because nothing is cropped). The
 * caption stays a link into the case study.
 */
function ExemplarFeature({ exemplar }: { exemplar: CommissionExemplar }) {
	return (
		<a
			href={exemplar.href}
			className={css({
				display: 'flex',
				flexDirection: 'column',
				gap: '2',
				minWidth: '0',
				color: 'inherit',
				textDecoration: 'none',
				_focusVisible: focusRing,
			})}
		>
			<span
				className={css({
					display: 'block',
					overflow: 'hidden',
					backgroundColor: 'bg.canvas',
					borderWidth: '1px',
					borderStyle: 'solid',
					borderColor: 'border.subtle',
					borderRadius: 'sm',
				})}
			>
				<img
					src={exemplar.src}
					alt={exemplar.alt}
					loading="lazy"
					decoding="async"
					className={css({
						display: 'block',
						width: '100%',
						height: 'auto',
					})}
				/>
			</span>
			<span
				className={css({
					fontFamily: 'sans',
					fontSize: 'md',
					fontWeight: '600',
					color: 'text.default',
					_hover: { textDecoration: 'underline' },
				})}
			>
				{exemplar.title}
			</span>
		</a>
	);
}

/**
 * One domain as ONE reel unit (Issue #1266 round-24, g01 — the
 * round-23 row-pairing still read as "a white panel of small
 * exemplars and thin description lines"). The exemplar is now the
 * section's PROTAGONIST: every service a published work evidences
 * renders as a large still (the figure column's full width, natural
 * aspect) beside its request scope at readable size — 「何を頼める
 * か」 answered by the artifact plus the ask in one composition.
 * Services no exemplar evidences collect into a single compact
 * 「その他の依頼範囲」 list, and exemplars whose `requestScope`
 * mapping is ambiguous keep an honest unscoped strip at the foot —
 * the ask is still real, it just has no published proof on this
 * page. The suspended notice stays the hero's first claim; the
 * exemplars are the 実績 beat; the 依頼の流れ anchor hands off to
 * the request flow in place.
 */
function ServiceBand({ group }: { group: (typeof COMMISSION_SERVICE_GROUPS)[number] }) {
	const exemplarsByScope = new Map<string, CommissionExemplar[]>();
	const unscopedExemplars: CommissionExemplar[] = [];
	for (const exemplar of group.exemplars) {
		const scope = exemplar.requestScope;
		if (scope !== undefined && group.services.some((service) => service.title === scope)) {
			const bucket = exemplarsByScope.get(scope);
			if (bucket) {
				bucket.push(exemplar);
			} else {
				exemplarsByScope.set(scope, [exemplar]);
			}
		} else {
			unscopedExemplars.push(exemplar);
		}
	}
	// Issue #1266 round-24 (g01) — the round-23 pairing still read as
	// "a white panel of small exemplars and thin description lines".
	// The composition inverts the weight: each service a published
	// work EVIDENCES leads as a large figure (the still at the
	// column's full width) with its request scope beside it at
	// readable size; services no exemplar evidences drop to ONE
	// compact list underneath, and exemplars whose `requestScope`
	// mapping is ambiguous keep an honest unscoped strip last. The
	// eye therefore travels suspended notice → big work → scope →
	// request flow, never re-parsing a detached service list.
	const evidenced = group.services
		.map((service) => ({ service, exemplars: exemplarsByScope.get(service.title) ?? [] }))
		.filter((entry) => entry.exemplars.length > 0);
	const restServices = group.services.filter(
		(service) => (exemplarsByScope.get(service.title) ?? []).length === 0,
	);
	const showRest = restServices.length > 0;
	const showUnscoped = unscopedExemplars.length > 0;
	return (
		<section aria-labelledby={`commission-group-${group.id}`} className={css({ minWidth: '0' })}>
			<h3
				id={`commission-group-${group.id}`}
				className={css({
					margin: '0',
					fontFamily: 'heading',
					fontSize: 'xl',
					fontWeight: '700',
					color: 'text.default',
				})}
			>
				{group.title}
				<span lang="en" className={css({ color: 'text.muted', fontSize: 'md' })}>
					{' '}
					/ {group.titleEn}
				</span>
			</h3>
			<div
				className={css({
					marginBlockStart: '6',
					display: 'flex',
					flexDirection: 'column',
					padding: '6',
					borderWidth: '1px',
					borderStyle: 'solid',
					borderColor: 'border.subtle',
					borderRadius: 'md',
					backgroundColor: 'bg.surface',
				})}
			>
				{evidenced.map((entry, entryIndex) => (
					<div
						key={entry.service.title}
						className={css({
							display: 'grid',
							gridTemplateColumns: { base: '1fr', lg: 'minmax(0, 3fr) minmax(0, 2fr)' },
							columnGap: '8',
							rowGap: '5',
							alignItems: 'start',
							paddingBlock: '6',
							...(entryIndex > 0 ? { borderBlockStart: '1px solid {colors.border.subtle}' } : {}),
						})}
					>
						<div className={css({ minWidth: '0' })}>
							<p className={css({ ...eyebrowMonoXs, margin: '0', marginBlockEnd: '3' })}>
								Delivered work — 実績
							</p>
							<div
								className={css({
									display: 'grid',
									gridTemplateColumns: {
										base: '1fr',
										sm: `repeat(${Math.min(entry.exemplars.length, 2)}, minmax(0, 1fr))`,
									},
									gap: '4',
								})}
							>
								{entry.exemplars.map((exemplar) => (
									<ExemplarFeature key={exemplar.href} exemplar={exemplar} />
								))}
							</div>
						</div>
						<div className={css({ minWidth: '0' })}>
							<p className={css({ ...eyebrowMonoXs, margin: '0', marginBlockEnd: '3' })}>
								Request scope — 依頼範囲
							</p>
							<ServiceScopeText service={entry.service} />
						</div>
					</div>
				))}
				{showRest ? (
					<div
						className={css({
							paddingBlock: '5',
							...(evidenced.length > 0
								? { borderBlockStart: '1px solid {colors.border.subtle}' }
								: {}),
						})}
					>
						<p className={css({ ...eyebrowMonoXs, margin: '0', marginBlockEnd: '3' })}>
							Other request scopes — その他の依頼範囲
						</p>
						<ul
							className={cx(
								listResetClassName,
								css({
									margin: '0',
									display: 'flex',
									flexDirection: 'column',
									gap: '3',
								}),
							)}
						>
							{restServices.map((service) => (
								<li
									key={service.title}
									className={css({
										display: 'flex',
										alignItems: 'baseline',
										flexWrap: 'wrap',
										gap: '3',
										minWidth: '0',
									})}
								>
									<span
										className={css({
											fontFamily: 'sans',
											fontSize: 'md',
											fontWeight: '600',
											color: 'text.default',
										})}
									>
										{service.title}
									</span>
									<span
										className={css({
											fontFamily: 'sans',
											fontSize: 'sm',
											color: 'text.muted',
										})}
									>
										{service.items ? service.items.join(' / ') : service.description}
									</span>
								</li>
							))}
						</ul>
					</div>
				) : null}
				{showUnscoped ? (
					<div
						className={css({
							paddingBlock: '5',
							...(evidenced.length > 0 || showRest
								? { borderBlockStart: '1px solid {colors.border.subtle}' }
								: {}),
						})}
					>
						<p className={css({ ...noteMonoSm, margin: '0', marginBlockEnd: '3' })}>
							関連する実績 / More delivered work
						</p>
						<div className={css({ display: 'flex', flexWrap: 'wrap', gap: '4' })}>
							{unscopedExemplars.map((exemplar) => (
								<ExemplarThumb key={exemplar.href} exemplar={exemplar} />
							))}
						</div>
					</div>
				) : null}
			</div>
		</section>
	);
}

function ProcessSection() {
	return (
		<PageSection labelledBy="commission-process-heading" separator>
			<CueTag
				index={2}
				label="Programme notes"
				timecodeSeed={94}
				className={css({ marginBlockEnd: '4' })}
			/>
			<SectionHeading
				id="commission-process-heading"
				eyebrow="02 — Process"
				title="依頼の流れ"
				titleEn="How a request flows"
			/>
			{/* Issue #1266 round-27 (g01) — the request procedure is
			    re-cut for GLANCEABLE ORDER: the round-26 layout boxed
			    every step in an identical hairline card, so the
			    sequence hid inside six matching tiles. Now each step
			    is a ruled ledger row on the continuous spine — a
			    display-scale numeral, the step title at heading
			    weight, the description at body size — so 1 → 6 reads
			    down the rail before any prose is parsed. The rows
			    deliberately carry NO panel surface: the flow owns
			    the spine grammar, and the boxed look is reserved for
			    the preparation checklist in the next act. */}
			<ol
				className={cx(
					listResetClassName,
					css({
						marginBlockStart: '8',
						maxWidth: '56rem',
						display: 'flex',
						flexDirection: 'column',
					}),
				)}
			>
				{COMMISSION_STEPS.map((step, stepIndex) => {
					const isLast = stepIndex === COMMISSION_STEPS.length - 1;
					return (
						<li
							key={step.step}
							className={css({
								display: 'flex',
								gap: '5',
								paddingBlock: '5',
								...(stepIndex > 0 ? { borderBlockStart: '1px solid {colors.border.subtle}' } : {}),
							})}
						>
							<div
								aria-hidden="true"
								className={css({
									display: 'flex',
									flexDirection: 'column',
									alignItems: 'center',
									flexShrink: '0',
								})}
							>
								<span
									className={css({
										width: '12',
										height: '12',
										display: 'inline-flex',
										alignItems: 'center',
										justifyContent: 'center',
										fontFamily: 'mono',
										fontSize: 'lg',
										fontWeight: '700',
										lineHeight: '1',
										color: 'text.default',
										borderWidth: '1px',
										borderStyle: 'solid',
										borderColor: 'border.strong',
										borderRadius: 'full',
										backgroundColor: 'bg.surface',
									})}
								>
									{step.step}
								</span>
								{isLast ? null : (
									<span
										className={css({
											flex: '1',
											width: '1px',
											minHeight: '8',
											marginBlock: '1',
											backgroundImage:
												'repeating-linear-gradient(180deg, {colors.border.strong} 0 4px, transparent 4px 8px)',
										})}
									/>
								)}
							</div>
							<div className={css({ flex: '1', minWidth: '0', paddingBlock: '1' })}>
								<div
									className={css({
										fontFamily: 'sans',
										fontSize: { base: 'md', lg: 'lg' },
										fontWeight: '700',
										lineHeight: '1.4',
										color: 'text.default',
									})}
								>
									{step.title}
								</div>
								<p
									className={css({
										margin: '0',
										marginBlockStart: '2',
										fontFamily: 'sans',
										fontSize: 'md',
										lineHeight: '1.7',
										color: 'text.muted',
									})}
								>
									{step.description}
								</p>
							</div>
						</li>
					);
				})}
			</ol>
		</PageSection>
	);
}

/**
 * 「相談前に用意する情報」 and 「受付再開後の連絡先」 as ONE section
 * (Issue #1266 design-expansion round 2, g01 review): the two used to
 * be separate full-width bands of the same box rhythm, so the reader
 * met them as two more rows. They are one decision — "what do I
 * prepare, and where do I take it" — so they now sit side by side:
 * the estimate inputs on the left, the post-reopening route on the
 * right, each in its own hairline panel under one heading.
 */
function AskSection() {
	return (
		<PageSection labelledBy="commission-ask-heading" separator>
			<CueTag
				index={3}
				label="House rules"
				timecodeSeed={95}
				className={css({ marginBlockEnd: '4' })}
			/>
			<SectionHeading
				id="commission-ask-heading"
				eyebrow="03 — Before you ask"
				title="相談の前に"
				titleEn="Prepare, then reach"
			/>
			{/* Issue #1266 round-27 (g01) — the two panels stop sharing
			    one strength: 「見積もりに必要な情報」 is the section's
			    protagonist, so it takes the wider tracks, the
			    `bg.subtle` well and a numbered checklist whose rows
			    scan as a list at a glance; 「受付再開後の連絡先」
			    stays a quiet hairline note on the narrower tracks —
			    same facts, differentiated by area, surface and
			    density instead of two identical cards. */}
			<Grid template="12" gap="6" className={css({ marginBlockStart: '8' })}>
				<GridItem span={{ base: 12, lg: 7 }} className={css({ minWidth: '0' })}>
					<section
						aria-labelledby="commission-requirements-heading"
						className={cx(
							hairlineBox,
							css({
								padding: '6',
								borderRadius: 'md',
								height: '100%',
								backgroundColor: 'bg.subtle',
							}),
						)}
					>
						<h3
							id="commission-requirements-heading"
							className={css({
								margin: '0',
								fontFamily: 'heading',
								fontSize: 'lg',
								fontWeight: '700',
								color: 'text.default',
							})}
						>
							見積もりに必要な情報
							<span lang="en" className={css({ color: 'text.muted', fontSize: 'md' })}>
								{' '}
								/ What an estimate needs
							</span>
						</h3>
						<p lang="ja" className={css({ ...bodySansMdReset, marginBlockStart: '4' })}>
							受付再開後、依頼時に以下を伺います:
						</p>
						{/* The checklist reads as a LIST, not a paragraph
						    stack: mono indices on hairline-separated rows,
						    body-size text, one item per line. */}
						<ol
							className={cx(
								listResetClassName,
								css({
									margin: '0',
									marginBlockStart: '4',
									display: 'flex',
									flexDirection: 'column',
								}),
							)}
						>
							{COMMISSION_REQUIREMENTS.map((item, itemIndex) => (
								<li
									key={item}
									className={css({
										display: 'flex',
										alignItems: 'baseline',
										gap: '3',
										paddingBlock: '3',
										...(itemIndex > 0
											? { borderBlockStart: '1px solid {colors.border.subtle}' }
											: {}),
									})}
								>
									<span
										aria-hidden="true"
										className={css({
											fontFamily: 'mono',
											fontSize: 'xs',
											fontVariantNumeric: 'tabular-nums',
											color: 'text.muted',
											flexShrink: '0',
										})}
									>
										{String(itemIndex + 1).padStart(2, '0')}
									</span>
									<span
										className={css({
											fontFamily: 'sans',
											fontSize: 'md',
											lineHeight: '1.8',
											color: 'text.default',
										})}
									>
										{item}
									</span>
								</li>
							))}
						</ol>
						<p
							lang="ja"
							className={css({
								margin: '0',
								marginBlockStart: '4',
								fontFamily: 'sans',
								fontSize: 'sm',
								color: 'text.muted',
							})}
						>
							場合によっては、追加で音源やイラスト、曲名などを伺うことがあります。
						</p>
					</section>
				</GridItem>
				<GridItem span={{ base: 12, lg: 5 }} className={css({ minWidth: '0' })}>
					<section
						aria-labelledby="commission-contact-heading"
						className={cx(
							hairlineBox,
							css({
								padding: '6',
								borderRadius: 'md',
								height: '100%',
								backgroundColor: 'transparent',
							}),
						)}
					>
						<h3
							id="commission-contact-heading"
							className={css({
								margin: '0',
								fontFamily: 'heading',
								fontSize: 'lg',
								fontWeight: '700',
								color: 'text.default',
							})}
						>
							受付再開後の連絡先
							<span lang="en" className={css({ color: 'text.muted', fontSize: 'md' })}>
								{' '}
								/ Where to reach after reopening
							</span>
						</h3>
						<p lang="ja" className={css({ ...bodySansMdReset, marginBlockStart: '4' })}>
							連絡は
							<TextLink href="/contact">/contact</TextLink>
							に掲載している連絡先
							経由で行います。このページにはメールアドレスを直接掲載していません。
						</p>
						<p
							lang="ja"
							className={css({
								margin: '0',
								marginBlockStart: '3',
								fontFamily: 'sans',
								fontSize: 'sm',
								color: 'text.muted',
							})}
						>
							通話などでのミーティングの対応は行っていません。料金は公開していません。受付再開後、依頼内容に応じて個別にお見積もりします。
						</p>
					</section>
				</GridItem>
			</Grid>
		</PageSection>
	);
}

function SoftwareSection() {
	return (
		<PageSection labelledBy="commission-software-heading" separator tone="sunken">
			<CueTag
				index={4}
				label="Credits"
				timecodeSeed={96}
				className={css({ marginBlockEnd: '4' })}
			/>
			<SectionHeading
				id="commission-software-heading"
				eyebrow="04 — Software"
				title="使用ソフトウェア"
				titleEn="Software used"
			/>
			{/* The tool credits roll inside a gate plate — the one
			    place a timecode chip marks the section's end (Issue
			    #1266 design expansion). Issue #1266 design-fix — the
			    chip used to pin to the plate's top-right corner, where
			    it landed on the グラフィック / Graphics heading (the
			    fourth of six groups in a four-column grid). The mark
			    now closes the plate as a bottom strip — still "the
			    section's end", never over content — and the six
			    groups sit in a balanced three-by-two grid. */}
			<FilmFramePlate className={css({ marginBlockStart: '8', padding: '6' })}>
				<Grid columns={3} gap="6">
					{COMMISSION_SOFTWARE.map((group) => (
						<div key={group.title}>
							<h3
								className={css({
									margin: '0',
									fontFamily: 'heading',
									fontSize: 'md',
									fontWeight: '700',
									color: 'text.default',
								})}
							>
								{group.title}
								<span lang="en" className={css({ color: 'text.muted', fontSize: 'sm' })}>
									{' '}
									/ {group.titleEn}
								</span>
							</h3>
							<Stack
								as="ul"
								gap="1"
								className={cx(listResetClassName, css({ marginBlockStart: '2' }))}
							>
								{group.tools.map((tool) => (
									<li key={tool} className={css(noteSansSmBare)}>
										{tool}
									</li>
								))}
							</Stack>
						</div>
					))}
				</Grid>
				<div
					className={css({
						display: 'flex',
						justifyContent: 'flex-end',
						borderBlockStart: '1px solid {colors.border.subtle}',
						paddingBlock: '2',
						paddingInline: '2',
						marginBlockStart: '6',
					})}
				>
					<TimecodeChip seed={98} />
				</div>
			</FilmFramePlate>
		</PageSection>
	);
}
