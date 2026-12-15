import { css, cx } from '../../../styled-system/css';
import {
	FieldPaper,
	FigStamp,
	MarginNote,
	SpecimenSheet,
	StampMark,
	Tape,
} from '../../editorial/field-notes';
import { PageSection } from '../../editorial/primitives/blocks/PageSection.tsx';
import { SectionHeading } from '../../editorial/primitives/blocks/SectionHeading.tsx';
import { SkipLink } from '../../editorial/primitives/blocks/SkipLink.tsx';
import { Badge } from '../../editorial/primitives/controls/Badge.tsx';
import { Panel } from '../../editorial/primitives/feedback/Panel.tsx';
import { StateMark } from '../../editorial/primitives/feedback/StateMark.tsx';
import { TextLink } from '../../editorial/primitives/feedback/TextLink.tsx';
import { Cluster, Stack, listResetClassName } from '../../editorial/primitives/layout/Flow.tsx';
import { Grid } from '../../editorial/primitives/layout/Grid.tsx';
import {
	bodySansMdPlain,
	bodySansMdReset,
	ledeSansLg,
	noteMonoSm,
	pageTitle,
} from '../../editorial/primitives/type/shared-styles.ts';
import {
	COMMISSION_REQUIREMENTS,
	COMMISSION_SERVICE_GROUPS,
	COMMISSION_SOFTWARE,
	COMMISSION_STEPS,
} from './logic.ts';

/**
 * Service group id → the `/portfolio` exhibition view that shows
 * that domain's representative works (Issue #1048 view contract).
 * A group without a mapping renders no REP strip rather than
 * pointing at a view that would not answer the question.
 */
const REP_VIEW: Readonly<Record<string, 'develop' | 'video' | 'design'>> = {
	development: 'develop',
	video: 'video',
};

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
				{/* Round-3 design review (Issue #1266): the intake
				    decision is ONE document — the suspended-state
				    ticket the hero used to preview in a single line
				    and the body status section repeated is merged
				    here, tape on the corner and the SUSPENDED stamp
				    over the panel's head. The requestable scope
				    (開発 / 映像) sits directly beneath it, so the
				    first view answers 「今頼めるか」「何を頼めるか」
				    in one glance instead of splitting them across
				    the fold. */}
				<div className={css({ position: 'relative' })}>
					<Tape position="top-right" rotate={5} width="72px" />
					<span className={css(noteMonoSm)}>FIELD LOG — CH.00 · /commission · request form</span>
					<h1 id="commission-hero-title" lang="ja" className={css(pageTitle)}>
						制作依頼 / Commission
					</h1>
					<p lang="ja" className={css(ledeSansLg)}>
						Web 開発・アプリケーション開発・映像制作の依頼についての案内です。
					</p>
					<IntakeTicket />
					{/* Issue #1298 — the entry names the three service
				    domains up front so the suspended-intake notice above
				    reads as "this scope, currently paused" rather than a
				    dead end for a hiring visitor. Round-3 review: the
				    scope badges ride DIRECTLY beneath the intake ticket —
				    「何を頼めるか」 answers 「今頼めるか」 without a scroll. */}
					<Cluster gap="2" className={css({ marginBlockStart: '6' })}>
						<Badge>Web 開発</Badge>
						<Badge>アプリケーション開発</Badge>
						<Badge>映像制作</Badge>
					</Cluster>
				</div>
			</PageSection>
			<main id="main">
				{/* Round-3 follow-up (Issue #1266): the suspended
				    reader's question is ONE priority — 「今頼めるか」
				    (the intake ticket + contact route in the hero) then
				    「何を頼めるか → どう進むか」 (scope → process →
				    estimate inputs). The scope sheet and the request
				    flow are therefore ONE section, not two chapters
				    with a section break between them; the standalone
				    contact section folded into the intake ticket. */}
				<PageSection labelledBy="commission-services-heading" separator rhythm="feature">
					<ServicesSection />
					<ProcessSection />
				</PageSection>
				<SoftwareSection />
			</main>
		</>
	);
}

/**
 * The ONE intake-status document (round-3 merge): the parked fact,
 * its honest explanation and the verified-channel pointer, mounted
 * as the filed request form — tape on the corner, the SUSPENDED
 * stamp over the panel's head. The wording is bound to the parked
 * fact in `src/about/data.ts`; if that fact changes, this notice
 * changes with it (same PR, same review). It renders inside the
 * hero so the page's first view IS the intake decision.
 */
function IntakeTicket() {
	return (
		<div className={css({ position: 'relative', marginBlockStart: '8' })}>
			<Tape position="top-left" rotate={-6} width="64px" />
			<StampMark
				flag="important"
				rotate={-5}
				className={css({ position: 'absolute', top: '-12px', right: '12px' })}
			>
				Suspended
			</StampMark>
			<Panel variant="surface" padding="6" radius="md" data-testid="commission-status">
				{/* Round-4 design review (Issue #1266): the parked fact
				    is the ticket's PROTAGONIST — 「新規受付停止中」
				    prints at display size above everything else in the
				    panel, so the first-readable element answers
				    「今頼めるか」 before any explanation. The pinned
				    sentence stays as the status line beneath it. */}
				<p
					className={css({
						display: 'flex',
						alignItems: 'center',
						gap: '3',
						margin: '0',
					})}
				>
					<StateMark kind="degraded" size="sm" />
					<span
						lang="ja"
						className={css({
							fontFamily: 'heading',
							fontSize: { base: '2xl', md: '3xl' },
							fontWeight: '700',
							lineHeight: '1.2',
							letterSpacing: '-0.01em',
							color: 'text.default',
						})}
					>
						新規受付停止中
					</span>
				</p>
				<p
					lang="ja"
					className={css({
						margin: '0',
						marginBlockStart: '2',
						fontFamily: 'sans',
						fontSize: 'md',
						color: 'text.muted',
					})}
				>
					現在、制作依頼の受付は休止しています。
				</p>
				{/* Round-4 follow-up (Issue #1266): the usable route
				    sits DIRECTLY beneath the status — the ticket's
				    reply slip. 「どこから連絡するか」 is the action
				    half of 「今頼めるか」, so it gets its own ruled
				    strip instead of hiding inside the third
				    paragraph. */}
				<p
					lang="ja"
					className={css({
						margin: '0',
						marginBlockStart: '4',
						paddingBlockStart: '3',
						borderBlockStartWidth: '1px',
						borderBlockStartStyle: 'dashed',
						borderBlockStartColor: 'border.subtle',
						display: 'flex',
						alignItems: 'baseline',
						gap: '2',
						flexWrap: 'wrap',
						fontFamily: 'sans',
						fontSize: 'md',
						color: 'text.default',
					})}
				>
					<span
						className={css({
							fontFamily: 'mono',
							fontSize: 'xs',
							letterSpacing: '0.08em',
							textTransform: 'uppercase',
							color: 'text.muted',
						})}
					>
						Reply via
					</span>
					連絡は
					<TextLink href="/contact">/contact</TextLink>
					に掲載している連絡先からどうぞ。受付再開の案内も同じ連絡先でお知らせします。
				</p>
				<p
					lang="ja"
					className={css({
						margin: '0',
						marginBlockStart: '3',
						fontFamily: 'sans',
						fontSize: 'md',
						lineHeight: '1.6',
						color: 'text.muted',
						maxWidth: '640px',
					})}
				>
					以下は依頼内容の案内です。休止中のため、依頼フォームや料金表は公開していません。
					依頼を検討する際の実績は
					<TextLink href="/portfolio">/portfolio</TextLink>
					で確認できます。このページにはメールアドレスを直接掲載していません。
					通話などでのミーティングの対応は行っていません。料金は公開していません。受付再開後、依頼内容に応じて個別にお見積もりします。
				</p>
			</Panel>
		</div>
	);
}

function ServicesSection() {
	// Issue #1298 — the services grid is the page's substance, so the
	// merged scope→process chapter takes the deliberate `feature`
	// beat on the wrapping PageSection (round-3 follow-up); the
	// uniform body/body/body rhythm was the audit's 「text-only,
	// no 緩急」 finding.
	return (
		<>
			<SectionHeading
				id="commission-services-heading"
				eyebrow={
					<span className={css({ display: 'inline-flex', alignItems: 'center', gap: '2' })}>
						<FigStamp fig="FIG.01" />
						01 — Services
					</span>
				}
				title="依頼できる内容"
				titleEn="What can be requested"
			/>
			{/* Design-fix round (Issue #1266): the two scope groups used
			    to be two unrelated cards; they are now ONE comparison
			    sheet — 開発 vs 映像 side by side on a single specimen
			    so a requester reads the scope as a choice between two
			    columns, not two separate lists. */}
			<SpecimenSheet
				eyebrow="SCOPE — WHAT CAN BE REQUESTED"
				meta="2 tracks"
				fig="PLATE.01"
				tape="both"
				className={css({ marginBlockStart: '8' })}
			>
				<Grid columns={2} gap={{ base: '6', md: '10' }}>
					{COMMISSION_SERVICE_GROUPS.map((group, groupIndex) => (
						<div
							key={group.id}
							className={css({
								minWidth: '0',
								// Round-9 review (Issue #1266): the two tracks
								// are ONE comparison — a hairline rule plus
								// air separates 開発 from 映像 once they sit
								// side by side, so the eye can hold both
								// columns at once instead of reading two
								// floating lists in sequence.
								...(groupIndex === 1
									? {
											borderInlineStartWidth: { md: '1px' },
											borderInlineStartStyle: { md: 'solid' },
											borderInlineStartColor: { md: 'border.subtle' },
											paddingInlineStart: { md: '6' },
										}
									: {}),
							})}
						>
							<p
								className={css({
									margin: '0',
									fontFamily: 'mono',
									fontSize: 'xs',
									letterSpacing: '0.1em',
									color: 'text.muted',
								})}
							>
								SVC.{String(groupIndex + 1).padStart(2, '0')} · {group.services.length} services
							</p>
							<h3
								className={css({
									margin: '0',
									marginBlockStart: '2',
									fontFamily: 'heading',
									// Round-17 review (Issue #1266, g01): the
									// two tracks used to read as one undifferentiated
									// list of small items — the domain heading now
									// takes display-adjacent weight so 「何を頼めるか」
									// is answered by the heading before any row is read.
									fontSize: '2xl',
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
							{/* Round-19 review (Issue #1266, g01): the
							    track's scope answers 「何を頼めるか」 in
							    one line before any service row is read. */}
							<p
								lang="ja"
								className={css({
									margin: '0',
									marginBlockStart: '2',
									fontFamily: 'sans',
									fontSize: 'sm',
									lineHeight: '1.6',
									color: 'text.muted',
								})}
							>
								{group.scope}
							</p>
							{/* Round-19 review (Issue #1266, g01): each track
							    shows ONE representative DELIVERABLE — a
							    specimen card naming the artifact a
							    commission of this track produces — so the
							    scope difference between 開発 (an
							    application/platform) and 映像 (a music
							    video / lyric motion piece) reads as a
							    visual comparison before the service
							    lists are read. */}
							{/* `Panel surface`, not `FieldPaper`: the
							    SpecimenSheet itself is note.stock, so a
							    second stock plate would vanish into
							    its own ground — the raised surface
							    keeps the specimen mounted and
							    readable (tone contract, ground
							    sections only). */}
							{REP_VIEW[group.id] ? (
								<Panel
									variant="surface"
									padding="6"
									radius="md"
									className={css({
										marginBlockStart: '4',
										display: 'flex',
										flexDirection: 'column',
										gap: '2',
									})}
								>
									<p className={css({ ...noteMonoSm, margin: '0' })}>
										DELIVERABLE — 代表的な成果物
									</p>
									<p
										className={css({
											margin: '0',
											fontFamily: 'heading',
											// Round-26 review (Issue #1266, g01):
											// the deliverable kind is the
											// column's protagonist — display-
											// adjacent weight, not a spec line.
											fontSize: { base: 'xl', md: '2xl' },
											fontWeight: '700',
											lineHeight: '1.25',
											color: 'text.default',
										})}
									>
										{group.deliverable.kind}
									</p>
									<p
										lang="ja"
										className={css({
											margin: '0',
											fontFamily: 'sans',
											fontSize: 'lg',
											fontWeight: '600',
											lineHeight: '1.4',
											color: 'text.default',
										})}
									>
										{group.deliverable.example}
									</p>
									<p
										className={css({
											margin: '0',
											fontFamily: 'sans',
											fontSize: 'xs',
											color: 'text.muted',
										})}
									>
										{group.deliverable.note}
									</p>
									<p className={css({ margin: '0', marginBlockStart: '2' })}>
										<TextLink href={`/portfolio?view=${REP_VIEW[group.id]}`}>
											この分野の制作例を見る
										</TextLink>
									</p>
								</Panel>
							) : null}
							{/* Round-26 review (Issue #1266, g01): the
							    service rows are the track's 対応項目 —
							    the scope checklist UNDER the
							    deliverable, not a second protagonist.
							    They open on their own mono label so the
							    column reads 成果物 → 対応項目 in one
							    pass, and their titles drop one step. */}
							<p
								className={css({
									margin: '0',
									marginBlockStart: '5',
									fontFamily: 'mono',
									fontSize: 'xs',
									letterSpacing: '0.1em',
									color: 'text.muted',
								})}
							>
								対応項目 — WHAT THE TRACK COVERS
							</p>
							<Stack
								as="ul"
								gap="4"
								className={cx(listResetClassName, css({ marginBlockStart: '3' }))}
							>
								{group.services.map((service) => (
									<li key={service.title}>
										{/* Round-17 review (Issue #1266, g01): each
										    service is a REQUEST TYPE, not a bullet —
										    the title takes heading weight and the
										    covered scope prints as one spec line,
										    so 代表的な依頼内容と対応範囲 scan before
										    the description is read. */}
										<div
											className={css({
												fontFamily: 'heading',
												// Round-26 (g01): service titles are
												// checklist entries under the
												// deliverable — one step quieter.
												fontSize: 'md',
												fontWeight: '600',
												lineHeight: '1.3',
												color: 'text.default',
											})}
										>
											{service.title}
										</div>
										{service.description ? (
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
										{service.items ? (
											<p
												className={css({
													margin: '0',
													marginBlockStart: '2',
													fontFamily: 'mono',
													fontSize: 'xs',
													letterSpacing: '0.04em',
													color: 'text.muted',
												})}
											>
												{service.items.join(' · ')}
											</p>
										) : null}
									</li>
								))}
							</Stack>
							{/* Round-5 review (Issue #1266): each track is the
							    ENTRY POINT into the request procedure, not a
							    dead-end list — the column closes with the
							    two waypoints a requester needs next: the
							    flow (FIG.02) and the estimate inputs that
							    ride beside its 見積もり beat. */}
							<p
								className={css({
									margin: '0',
									marginBlockStart: '5',
									paddingBlockStart: '3',
									borderBlockStartWidth: '1px',
									borderBlockStartStyle: 'dashed',
									borderBlockStartColor: 'border.subtle',
									fontFamily: 'mono',
									fontSize: 'xs',
									letterSpacing: '0.04em',
									color: 'text.muted',
								})}
							>
								頼むとき → <TextLink href="#commission-process-heading">依頼の流れ</TextLink>
								{' · '}
								<TextLink href="#commission-estimate-inputs">見積もりに必要な情報</TextLink>
							</p>
						</div>
					))}
				</Grid>
				<div className={css({ marginBlockStart: '6' })}>
					<MarginNote flag="reference">
						受付は休止中 — the scope above is the reference for when intake reopens
					</MarginNote>
				</div>
			</SpecimenSheet>
		</>
	);
}

function ProcessSection() {
	// Design-fix round (Issue #1266): the six steps used to be six
	// identical boxes — no direction, and the estimate inputs sat
	// three sections away from the 見積もり step that consumes them.
	// The flow is now a directional route (numbered rail + a mono
	// route strip that reads left-to-right), and the estimate-input
	// sheet sits INSIDE the rail directly beneath the 見積もり
	// beat (round-17 review, Issue #1266) — 「何を・いつ用意するか」
	// reads as one continuous procedure, not two columns to
	// reconcile.
	return (
		// Round-3 follow-up (Issue #1266): the flow is the second
		// half of the SAME scope→process chapter — it opens with
		// its own FIG.02 heading but no section break, so the
		// estimate inputs read as the procedure's own appendix.
		<>
			<div className={css({ marginBlockStart: '10' })}>
				<SectionHeading
					id="commission-process-heading"
					eyebrow={
						<span className={css({ display: 'inline-flex', alignItems: 'center', gap: '2' })}>
							<FigStamp fig="FIG.02" />
							02 — Process
						</span>
					}
					title="依頼の流れ"
					titleEn="How a request flows"
				/>
			</div>
			{/* Round-26 review (Issue #1266, g01): the six beats now
			    open as ONE continuous flow MAP — a single
			    hairline-gridded strip of numbered cells the reader
			    can hold before any detail is read — and the strip
			    stays PINNED while the detail rail below is read,
			    so a step's position in the flow is never lost after
			    its description. The 見積もり prep sheet stays hung
			    inside step 03's row as its reference field, so the
			    map, the rail and the attachment read as one
			    procedure. */}
			<div
				className={css({
					position: 'sticky',
					top: '0',
					zIndex: '10',
					marginBlockStart: '6',
					paddingBlock: '2',
					backgroundColor: 'note.paper',
				})}
			>
				<p
					className={css({
						margin: '0',
						marginBlockEnd: '2',
						fontFamily: 'mono',
						fontSize: 'xs',
						letterSpacing: '0.1em',
						color: 'text.muted',
					})}
				>
					FLOW MAP — 全体の流れ / the whole procedure at a glance
				</p>
				<ol
					className={css({
						listStyle: 'none',
						margin: '0',
						padding: '0',
						display: 'grid',
						gridTemplateColumns: {
							base: 'repeat(2, minmax(0, 1fr))',
							md: 'repeat(3, minmax(0, 1fr))',
							lg: 'repeat(6, minmax(0, 1fr))',
						},
						// One continuous strip at every breakpoint: the
						// strip owns the top + inline-start rules and
						// every cell carries its own end + bottom
						// hairline, so the grid lines close into a
						// single frame with no doubled edges.
						borderBlockStartWidth: '1px',
						borderInlineStartWidth: '1px',
						borderStyle: 'solid',
						borderColor: 'border.subtle',
						borderRadius: 'sm',
						overflow: 'hidden',
					})}
				>
					{COMMISSION_STEPS.map((step) => (
						<li
							key={step.step}
							className={css({
								display: 'flex',
								alignItems: 'baseline',
								gap: '2',
								minWidth: '0',
								padding: '3',
								backgroundColor: 'note.paper',
								borderInlineEndWidth: '1px',
								borderBlockEndWidth: '1px',
								borderStyle: 'solid',
								borderColor: 'border.subtle',
							})}
						>
							<span
								className={css({
									fontFamily: 'mono',
									fontSize: 'xs',
									fontVariantNumeric: 'tabular-nums',
									letterSpacing: '0.04em',
									flexShrink: '0',
									// Round-19 (g01): 見積もり stays the
									// flow's hinge — its number carries
									// the accent ink in the map too.
									color: step.step === 3 ? 'text.accent' : 'text.muted',
								})}
							>
								{String(step.step).padStart(2, '0')}
							</span>
							<span
								className={css({
									fontFamily: 'sans',
									fontSize: 'sm',
									fontWeight: '600',
									lineHeight: '1.4',
									color: 'text.default',
									minWidth: '0',
								})}
							>
								{step.title}
							</span>
						</li>
					))}
				</ol>
			</div>
			{/* Round-25 review (Issue #1266, g01): the sheet used to
			    be its own `<li>` BETWEEN step 03 and step 04, so the
			    numbered rail broke at the flow's hinge — the eye
			    lost 03 → 04 inside a full-width panel. The prep
			    sheet now mounts INSIDE step 03's row, in the text
			    column beside the continuing survey line, so the
			    six beats read as ONE flow with 03's attachment
			    hanging off it. */}
			<div className={css({ marginBlockStart: '8' })}>
				<p
					className={css({
						margin: '0',
						fontFamily: 'mono',
						fontSize: 'xs',
						letterSpacing: '0.1em',
						color: 'text.muted',
					})}
				>
					FLOW — 依頼の工程 / the request procedure
				</p>
				<ol
					className={cx(
						listResetClassName,
						css({ display: 'block', minWidth: '0', marginBlockStart: '4' }),
					)}
				>
					{COMMISSION_STEPS.map((step, index) => (
						<ProcessStepRow
							key={step.step}
							step={step}
							last={index === COMMISSION_STEPS.length - 1}
						/>
					))}
				</ol>
			</div>
		</>
	);
}

/**
 * The estimate-inputs appendix (round-17 review, Issue #1266;
 * re-hung in round-25, g01): mounted INSIDE step 03's row — in
 * the step's own text column, off a dashed drop-line — so the
 * sheet reads as step 03's attachment while the numbered rail
 * continues unbroken to steps 04–06. The `id` anchor is
 * unchanged — the step row's 「estimate inputs below」 link and
 * any external `#commission-estimate-inputs` reference still
 * land.
 */
function EstimateInputsSheet() {
	return (
		<div
			id="commission-estimate-inputs"
			className={css({
				marginBlockStart: '4',
				// The drop-line: a dashed rule drops from step 03's
				// text column and the prep sheet hangs off it, so the
				// attachment reads structurally before any label is
				// read.
				paddingInlineStart: '4',
				borderInlineStartWidth: '1px',
				borderInlineStartStyle: 'dashed',
				borderInlineStartColor: 'border.subtle',
			})}
		>
			<FieldPaper
				className={css({
					display: 'flex',
					flexDirection: 'column',
					gap: '3',
					padding: { base: '5', md: '6' },
				})}
			>
				<Tape position="top-left" rotate={-6} width="56px" />
				<p
					className={css({
						margin: '0',
						fontFamily: 'mono',
						fontSize: 'xs',
						letterSpacing: '0.1em',
						color: 'text.muted',
					})}
				>
					PREP — STEP 03 · 見積もりに必要な情報
				</p>
				<h3
					className={css({
						margin: '0',
						fontFamily: 'heading',
						fontSize: 'lg',
						fontWeight: '700',
						color: 'text.default',
					})}
				>
					見積もりに必要な情報
				</h3>
				<p lang="ja" className={css(bodySansMdReset)}>
					受付再開後、依頼時に以下を伺います。開発・映像どちらの依頼にも共通の準備項目です:
				</p>
				<Stack as="ul" gap="2" className={listResetClassName}>
					{/* Round-19 review (Issue #1266, g01): the prep
						    items are a checklist a requester scans
						    before writing — mono ordinals make the
						    five topics countable at a glance. */}
					{COMMISSION_REQUIREMENTS.map((item, itemIndex) => (
						<li
							key={item}
							className={css({
								...bodySansMdPlain,
								display: 'flex',
								alignItems: 'baseline',
								gap: '3',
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
							<span>{item}</span>
						</li>
					))}
				</Stack>
				<p
					lang="ja"
					className={css({
						margin: '0',
						fontFamily: 'sans',
						fontSize: 'sm',
						color: 'text.muted',
					})}
				>
					場合によっては、追加で音源やイラスト、曲名などを伺うことがあります。
				</p>
				{/* The sheet closes the trace — what the requester
					    prepares at 見積もり hands off to the production
					    beats that follow it on the rail. */}
				<p
					className={css({
						margin: '0',
						paddingBlockStart: '3',
						borderBlockStartWidth: '1px',
						borderBlockStartStyle: 'dashed',
						borderBlockStartColor: 'border.subtle',
						fontFamily: 'mono',
						fontSize: 'xs',
						letterSpacing: '0.04em',
						color: 'text.muted',
					})}
				>
					このあとの工程 → STEP 04 制作開始 · STEP 05 レビュー・修正 · STEP 06 納品
				</p>
			</FieldPaper>
		</div>
	);
}

/**
 * One beat of the request route — a numbered medallion on a
 * connecting rail, so the six steps read as a path with a
 * direction instead of six equal boxes.
 */
function ProcessStepRow({
	step,
	last,
}: {
	step: (typeof COMMISSION_STEPS)[number];
	last: boolean;
}) {
	return (
		<li
			className={css({
				display: 'grid',
				gridTemplateColumns: 'auto minmax(0, 1fr)',
				columnGap: '4',
				paddingBlock: '3',
			})}
		>
			{/* The rail: the numbered medallion with the survey line
			    continuing to the next beat. */}
			<div className={css({ display: 'flex', flexDirection: 'column', alignItems: 'center' })}>
				<span
					aria-hidden="true"
					className={css({
						flexShrink: '0',
						width: '9',
						height: '9',
						display: 'inline-flex',
						alignItems: 'center',
						justifyContent: 'center',
						fontFamily: 'mono',
						fontSize: 'sm',
						fontWeight: '700',
						// Round-19 review (Issue #1266, g01): the hinge
						// medallion carries the accent ink so 見積もり
						// reads as the route's turning point, not
						// step 3 of 6.
						color: step.step === 3 ? 'text.accent' : 'text.default',
						backgroundColor: 'note.stock',
						borderWidth: '1px',
						borderStyle: 'solid',
						borderColor: 'border.subtle',
						borderRadius: 'full',
					})}
				>
					{step.step}
				</span>
				{last ? null : (
					<span
						aria-hidden="true"
						className={css({
							flex: '1',
							width: '0',
							borderInlineStartWidth: '1px',
							borderInlineStartStyle: 'dashed',
							borderInlineStartColor: 'border.subtle',
							marginBlock: '1',
						})}
					/>
				)}
			</div>
			<div className={css({ minWidth: '0', paddingBlockStart: '1' })}>
				<div
					className={css({
						display: 'flex',
						alignItems: 'baseline',
						gap: '2',
						flexWrap: 'wrap',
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
						{step.title}
					</span>
					{step.step === 3 ? (
						// Round-19 review (Issue #1266, g01): the hinge
						// tag names WHY this beat differs — the prep
						// sheet below is bound to it.
						<span className={css({ ...noteMonoSm, color: 'text.default' })}>Hinge — 節目</span>
					) : null}
					{step.step === 3 ? (
						// Round-5 review (Issue #1266); round-17 — the
						// sheet now sits directly beneath this step, so
						// the tie is a real anchor AND a downward
						// pointer: the step names the sheet and jumps
						// to it. Round-25 — the sheet hangs INSIDE this
						// row off a drop-line, so the pointer still
						// lands on the same anchor.
						<TextLink href="#commission-estimate-inputs" className={css(noteMonoSm)}>
							estimate inputs below ↓
						</TextLink>
					) : null}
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
				{/* Round-25 review (Issue #1266, g01): step 03's prep
				    sheet mounts HERE — inside the step's own row, in
				    the text column — so the numbered rail continues
				    beside it to steps 04–06 and the six beats read as
				    one flow before any text is read. */}
				{step.step === 3 ? <EstimateInputsSheet /> : null}
			</div>
		</li>
	);
}

function SoftwareSection() {
	// Round-3 review (Issue #1266): the software inventory is
	// SUPPLEMENT — it answers "what would this be made with", not
	// "can I ask now". It drops from a six-card grid to a compact
	// ledger strip: one line per group, small ink, no plate. The
	// heading stays so the record remains findable; the page's
	// weight stays on the intake decision and the procedure.
	return (
		<PageSection labelledBy="commission-software-heading" separator tone="sunken">
			<SectionHeading
				id="commission-software-heading"
				eyebrow={
					<span className={css({ display: 'inline-flex', alignItems: 'center', gap: '2' })}>
						<FigStamp fig="FIG.03" />
						03 — Supplement
					</span>
				}
				title="使用ソフトウェア"
				titleEn="Software used"
			/>
			<dl
				className={cx(
					listResetClassName,
					css({
						margin: '0',
						marginBlockStart: '6',
						display: 'flex',
						flexDirection: 'column',
					}),
				)}
			>
				{COMMISSION_SOFTWARE.map((group) => (
					<div
						key={group.title}
						className={css({
							display: 'flex',
							alignItems: 'baseline',
							gap: '3',
							flexWrap: 'wrap',
							paddingBlock: '2',
							borderBlockEndWidth: '1px',
							borderBlockEndStyle: 'solid',
							borderBlockEndColor: 'border.subtle',
						})}
					>
						<dt
							className={css({
								flexShrink: '0',
								minWidth: '9rem',
								fontFamily: 'sans',
								fontSize: 'sm',
								fontWeight: '600',
								color: 'text.default',
							})}
						>
							{group.title}
							<span lang="en" className={css({ color: 'text.muted', fontWeight: '400' })}>
								{' '}
								/ {group.titleEn}
							</span>
						</dt>
						<dd
							className={css({
								margin: '0',
								fontFamily: 'mono',
								fontSize: 'xs',
								letterSpacing: '0.02em',
								color: 'text.muted',
							})}
						>
							{group.tools.join(' · ')}
						</dd>
					</div>
				))}
			</dl>
		</PageSection>
	);
}
