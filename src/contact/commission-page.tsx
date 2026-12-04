import { css, cx } from '../../styled-system/css';
import { Badge } from '../editorial/primitives/Badge';
import { Cluster, Stack, listResetClassName } from '../editorial/primitives/Flow';
import { Grid, GridItem } from '../editorial/primitives/Grid';
import { PageSection } from '../editorial/primitives/PageSection';
import { Panel } from '../editorial/primitives/Panel';
import { SectionHeading } from '../editorial/primitives/SectionHeading';
import { SkipLink } from '../editorial/primitives/SkipLink';
import { StateMark } from '../editorial/primitives/StateMark';
import { TextLink } from '../editorial/primitives/TextLink';
import {
	bodySansMdPlain,
	bodySansMdReset,
	focusRing,
	ledeSansLg,
	noteMonoSm,
	noteSansSmBare,
	pageTitle,
} from '../editorial/primitives/shared-styles';
import { toneRebinds } from '../editorial/primitives/tone-styles';
import {
	CueTag,
	FilmFramePlate,
	FilmPerforation,
	SceneBreak,
	TimecodeChip,
} from '../editorial/screening';
import {
	COMMISSION_REQUIREMENTS,
	COMMISSION_SERVICE_GROUPS,
	COMMISSION_SOFTWARE,
	COMMISSION_STEPS,
} from './commission';

/**
 * The hairline box the outlined callouts share (requirements note,
 * contact note, process steps): `Panel variant="plain"` owns the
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
				<Panel
					variant="surface"
					padding="10"
					radius="md"
					data-testid="commission-status"
					className={css({
						margin: '0',
						marginBlockStart: '8',
						borderWidth: '1px',
						borderColor: 'border.subtle',
						borderStyle: 'solid',
						maxWidth: '720px',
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
					<Cluster gap="2" className={css({ marginBlockStart: '4' })}>
						<Badge>Web 開発</Badge>
						<Badge>アプリケーション開発</Badge>
						<Badge>映像制作</Badge>
					</Cluster>
					<p
						lang="ja"
						className={css({
							display: 'flex',
							alignItems: 'center',
							gap: '3',
							margin: '0',
							marginBlockStart: '4',
							fontFamily: 'sans',
							fontSize: { base: 'lg', md: 'xl' },
							fontWeight: '700',
							lineHeight: '1.35',
							color: 'text.default',
						})}
					>
						<StateMark kind="degraded" size="sm" />
						現在、制作依頼の受付は休止しています。
					</p>
					<p
						lang="ja"
						className={css({
							margin: '0',
							marginBlockStart: '4',
							fontFamily: 'sans',
							fontSize: 'md',
							lineHeight: '1.7',
							color: 'text.muted',
							maxWidth: '640px',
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
			/>
			<Stack gap="10" className={css({ marginBlockStart: '10' })}>
				{COMMISSION_SERVICE_GROUPS.map((group) => (
					<ServiceBand key={group.id} group={group} />
				))}
			</Stack>
		</PageSection>
	);
}

/**
 * One domain as a screening band: representative work LARGE beside
 * the request scope, remaining delivered works demoted to a quiet
 * supplement strip below. Bands are separated by whitespace alone —
 * no card chrome — so 開発 and 映像 read as two reels of one
 * programme.
 */
function ServiceBand({ group }: { group: (typeof COMMISSION_SERVICE_GROUPS)[number] }) {
	const lead = group.exemplars[0] ?? null;
	const rest = group.exemplars.slice(1);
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
			<Grid template="12" gap="6" className={css({ marginBlockStart: '6' })}>
				{lead ? (
					<GridItem span={{ base: 12, lg: 7 }} className={css({ minWidth: '0' })}>
						<a
							href={lead.href}
							className={css({
								display: 'flex',
								flexDirection: 'column',
								gap: '3',
								color: 'inherit',
								textDecoration: 'none',
								_focusVisible: focusRing,
							})}
						>
							<span
								className={css({
									display: 'block',
									aspectRatio: '16 / 9',
									overflow: 'hidden',
									backgroundColor: 'bg.canvas',
									borderWidth: '1px',
									borderStyle: 'solid',
									borderColor: 'border.subtle',
									borderRadius: 'sm',
								})}
							>
								<img
									src={lead.src}
									alt={lead.alt}
									loading="lazy"
									decoding="async"
									className={css({
										display: 'block',
										width: '100%',
										height: '100%',
										objectFit: 'cover',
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
								{lead.title}
								<span className={css(noteMonoSm)}> — 代表作 / lead work</span>
							</span>
						</a>
						{/* Issue #1266 round-20 (g01 opportunistic) — the
						    large image now names WHICH request it
						    evidences: the exemplar's own
						    `requestScope` (a service title from this
						    group's list, set only where the mapping is
						    unambiguous) sits directly under the lead
						    work, so 「関連する実績」 answers どの依頼に
						    対応するか before the reader opens the
						    case study. */}
						{lead.requestScope ? (
							<p className={css({ ...noteMonoSm, margin: '0' })}>
								対応する依頼 — {lead.requestScope}
							</p>
						) : null}
					</GridItem>
				) : null}
				<GridItem span={{ base: 12, lg: lead ? 5 : 12 }} className={css({ minWidth: '0' })}>
					{/* The request scope sits ADJACENT to the work it
					    produced: every askable service in one compact
					    list, items inlined, so 「何を頼めるか」 is
					    answered without unfolding anything. */}
					<p className={css(noteMonoSm)}>依頼範囲 / Request scope</p>
					<Stack as="ul" gap="3" className={cx(listResetClassName, css({ marginBlockStart: '3' }))}>
						{group.services.map((service) => (
							<li key={service.title}>
								<div
									className={css({
										fontFamily: 'sans',
										fontSize: 'md',
										fontWeight: '600',
										color: 'text.default',
									})}
								>
									{service.title}
								</div>
								{service.items ? (
									<p
										className={css({
											margin: '0',
											marginBlockStart: '1',
											fontFamily: 'sans',
											fontSize: 'sm',
											color: 'text.muted',
										})}
									>
										{service.items.join(' / ')}
									</p>
								) : service.description ? (
									<p
										className={css({
											margin: '0',
											marginBlockStart: '1',
											fontFamily: 'sans',
											fontSize: 'sm',
											color: 'text.muted',
										})}
									>
										{service.description}
									</p>
								) : null}
							</li>
						))}
					</Stack>
				</GridItem>
			</Grid>
			{rest.length > 0 ? (
				<div
					className={css({
						marginBlockStart: '6',
						paddingBlockStart: '4',
						borderBlockStart: '1px dashed {colors.border.subtle}',
					})}
				>
					<p className={css(noteMonoSm)}>関連する実績 / More delivered work</p>
					{/* Issue #1266 design-fix round 5 (g01) — the related
					    works are a small CONTINUOUS CUT, not a second
					    gallery: the strip runs through sprocket rails
					    like film through the gate, and each frame uses
					    `contain` so the whole image — including any
					    text inside it (the MultiSlicer defect) — is
					    always visible instead of cropped mid-glyph. */}
					<div
						style={toneRebinds('inverse')}
						className={css({
							marginBlockStart: '3',
							backgroundColor: 'bg.inverse',
							padding: '3',
							borderRadius: 'sm',
						})}
					>
						<FilmPerforation
							className={css({
								display: 'block',
								width: '100%',
								height: '8px',
								color: 'text.muted',
								opacity: '0.5',
							})}
						/>
						<ul
							className={cx(
								listResetClassName,
								css({
									display: 'grid',
									gridTemplateColumns: {
										base: '1fr',
										sm: `repeat(${Math.min(rest.length, 3)}, 1fr)`,
									},
									gap: '3',
									marginBlock: '2',
								}),
							)}
						>
							{rest.map((exemplar) => (
								<li key={exemplar.href} className={css({ minWidth: '0' })}>
									<a
										href={exemplar.href}
										className={css({
											display: 'flex',
											flexDirection: 'column',
											gap: '2',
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
												borderColor: 'border.strong',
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
													// `contain`, never `cover`: a related
													// work is a reference still, so the
													// WHOLE frame — text included — must
													// stay legible (round-5 g01 defect:
													// MultiSlicer's cover crop cut its
													// bottom row mid-word).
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
								</li>
							))}
						</ul>
						<FilmPerforation
							className={css({
								display: 'block',
								width: '100%',
								height: '8px',
								color: 'text.muted',
								opacity: '0.5',
							})}
						/>
					</div>
				</div>
			) : null}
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
			{/* Issue #1266 design-expansion round 2 (g01) — the request
			    flow is a SEQUENCE, so it is drawn as one: numbered
			    nodes on a continuous spine, each step's connector
			    visibly feeding the next. The rail is decorative
			    (`aria-hidden`); the `<ol>` keeps the real order. */}
			<ol
				className={cx(
					listResetClassName,
					css({
						marginBlockStart: '8',
						maxWidth: '720px',
						display: 'flex',
						flexDirection: 'column',
					}),
				)}
			>
				{COMMISSION_STEPS.map((step, stepIndex) => {
					const isLast = stepIndex === COMMISSION_STEPS.length - 1;
					return (
						<li key={step.step} className={css({ display: 'flex', gap: '4' })}>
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
										width: '10',
										height: '10',
										display: 'inline-flex',
										alignItems: 'center',
										justifyContent: 'center',
										fontFamily: 'mono',
										fontSize: 'sm',
										fontWeight: '700',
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
							<Panel
								variant="plain"
								padding="4"
								radius="md"
								className={cx(
									hairlineBox,
									css({ flex: '1', minWidth: '0', marginBlockEnd: isLast ? '0' : '4' }),
								)}
							>
								<div
									className={css({
										fontFamily: 'sans',
										fontSize: 'md',
										fontWeight: '600',
										color: 'text.default',
									})}
								>
									{step.title}
								</div>
								<p
									className={css({
										margin: '0',
										marginBlockStart: '1',
										fontFamily: 'sans',
										fontSize: 'sm',
										color: 'text.muted',
									})}
								>
									{step.description}
								</p>
							</Panel>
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
			<Grid columns={2} gap="6" className={css({ marginBlockStart: '8' })}>
				<section
					aria-labelledby="commission-requirements-heading"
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
					<Stack as="ul" gap="2" className={cx(listResetClassName, css({ marginBlockStart: '4' }))}>
						{COMMISSION_REQUIREMENTS.map((item) => (
							<li key={item} className={css(bodySansMdPlain)}>
								{item}
							</li>
						))}
					</Stack>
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
						に掲載している verified channel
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
