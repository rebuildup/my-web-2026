import { css, cx } from '../../styled-system/css';
import {
	FieldPaper,
	FigStamp,
	MarginNote,
	SpecimenSheet,
	StampMark,
	Tape,
} from '../editorial/field-notes';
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
	ledeSansLg,
	noteMonoSm,
	noteSansSmBare,
	pageTitle,
} from '../editorial/primitives/shared-styles';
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
				<ServicesSection />
				<ProcessSection />
				<SoftwareSection />
				<ContactSection />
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
				{/* Issue #1298 — the paused state is a status, not a
				    wall: the StateMark + the portfolio pointer keep the
				    job-hunting funnel open (a visitor evaluating this
				    person can still see shipped work) while the intake
				    itself stays honestly suspended. */}
				<p
					lang="ja"
					className={css({
						display: 'flex',
						alignItems: 'center',
						gap: '3',
						margin: '0',
						fontFamily: 'sans',
						fontSize: 'lg',
						fontWeight: '600',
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
						marginBlockStart: '3',
						fontFamily: 'sans',
						fontSize: 'md',
						lineHeight: '1.6',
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
		</div>
	);
}

function ServicesSection() {
	// Issue #1298 — the services grid is the page's substance, so it
	// takes the deliberate `feature` beat; the uniform body/body/body
	// rhythm was the audit's 「text-only, no 緩急」 finding.
	return (
		<PageSection labelledBy="commission-services-heading" separator rhythm="feature">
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
						<div key={group.id} className={css({ minWidth: '0' })}>
							<p
								className={css({
									margin: '0',
									fontFamily: 'mono',
									fontSize: 'xs',
									letterSpacing: '0.1em',
									color: 'text.muted',
								})}
							>
								SVC.{String(groupIndex + 1).padStart(2, '0')}
							</p>
							<h3
								className={css({
									margin: '0',
									marginBlockStart: '2',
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
							<Stack
								as="ul"
								gap="4"
								className={cx(listResetClassName, css({ marginBlockStart: '4' }))}
							>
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
											<Stack
												as="ul"
												gap="1"
												className={cx(listResetClassName, css({ marginBlockStart: '2' }))}
											>
												{service.items.map((item) => (
													<li key={item} className={css(noteSansSmBare)}>
														{item}
													</li>
												))}
											</Stack>
										) : null}
									</li>
								))}
							</Stack>
						</div>
					))}
				</Grid>
				<div className={css({ marginBlockStart: '6' })}>
					<MarginNote flag="reference">
						受付は休止中 — the scope above is the reference for when intake reopens
					</MarginNote>
				</div>
			</SpecimenSheet>
		</PageSection>
	);
}

function ProcessSection() {
	// Design-fix round (Issue #1266): the six steps used to be six
	// identical boxes — no direction, and the estimate inputs sat
	// three sections away from the 見積もり step that consumes them.
	// The flow is now a directional route (numbered rail + a mono
	// route strip that reads left-to-right) and the estimate-input
	// sheet rides BESIDE the steps, aligned with the 見積もり beat.
	return (
		// Round-3 review (Issue #1266): the procedure carries the
		// page's second weight — the estimate inputs already ride
		// beside the 見積もり beat, so the flow itself takes the
		// deliberate `feature` rhythm like the scope sheet.
		<PageSection labelledBy="commission-process-heading" separator rhythm="feature">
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
			{/* The route strip — the whole flow at a glance, read
			    left to right like a survey plan. */}
			<p
				className={css({
					margin: '0',
					marginBlockStart: '6',
					fontFamily: 'mono',
					fontSize: 'xs',
					letterSpacing: '0.04em',
					color: 'text.muted',
					display: 'flex',
					flexWrap: 'wrap',
					alignItems: 'baseline',
					gap: '1',
				})}
			>
				{COMMISSION_STEPS.map((step, index) => (
					<span
						key={step.step}
						className={css({ display: 'inline-flex', alignItems: 'baseline', gap: '1' })}
					>
						{index > 0 ? <span aria-hidden="true">→</span> : null}
						<span className={css({ color: 'text.default' })}>{step.title}</span>
					</span>
				))}
			</p>
			<Grid template="12" gap="6" className={css({ marginBlockStart: '8' })}>
				<GridItem span={{ base: 12, lg: 7 }} className={css({ minWidth: '0' })}>
					<ol className={cx(listResetClassName)}>
						{COMMISSION_STEPS.map((step, index) => (
							<ProcessStepRow
								key={step.step}
								step={step}
								last={index === COMMISSION_STEPS.length - 1}
							/>
						))}
					</ol>
				</GridItem>
				<GridItem span={{ base: 12, lg: 5 }} className={css({ minWidth: '0' })}>
					{/* The estimate inputs ride beside the flow — the
					    reader meets them at the 見積もり beat, not three
					    sections later. */}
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
							ESTIMATE INPUTS — STEP 03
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
							受付再開後、依頼時に以下を伺います:
						</p>
						<Stack as="ul" gap="2" className={listResetClassName}>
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
								fontFamily: 'sans',
								fontSize: 'sm',
								color: 'text.muted',
							})}
						>
							場合によっては、追加で音源やイラスト、曲名などを伺うことがあります。
						</p>
					</FieldPaper>
				</GridItem>
			</Grid>
		</PageSection>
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
						color: 'text.default',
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
						<span className={css(noteMonoSm)}>— estimate inputs listed beside →</span>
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

function ContactSection() {
	return (
		<PageSection labelledBy="commission-contact-heading" separator>
			<SectionHeading
				id="commission-contact-heading"
				eyebrow={
					<span className={css({ display: 'inline-flex', alignItems: 'center', gap: '2' })}>
						<FigStamp fig="FIG.04" />
						04 — Contact
					</span>
				}
				title="連絡方法"
				titleEn="How to reach"
			/>
			<div className={css({ position: 'relative', marginBlockStart: '6', maxWidth: '720px' })}>
				<Tape position="top-right" rotate={5} width="56px" />
				<Panel variant="plain" padding="6" radius="md" className={cx(hairlineBox)}>
					<p lang="ja" className={css(bodySansMdReset)}>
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
				</Panel>
			</div>
		</PageSection>
	);
}
