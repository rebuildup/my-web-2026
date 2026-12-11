import { css, cx } from '../../../styled-system/css';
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
	noteSansSmBare,
	pageTitle,
} from '../../editorial/primitives/type/shared-styles.ts';
import { PinnedArtifact } from '../../editorial/workshop/artifact.tsx';
import { JobTicket, StencilTag } from '../../editorial/workshop/devices.tsx';
import { WorkshopInk } from '../../editorial/workshop/ink.tsx';
import { workshopTextures } from '../../editorial/workshop/surfaces/textures.ts';
import {
	COMMISSION_REQUIREMENTS,
	COMMISSION_SERVICE_GROUPS,
	COMMISSION_SOFTWARE,
	COMMISSION_STEPS,
} from './logic.ts';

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
 * One tool name on a pinned packet — a stamped tag, not a list
 * row: mono face, hairline seat, the same border vocabulary the
 * job ticket's perforation uses.
 */
const toolTagClassName = css({
	display: 'inline-flex',
	alignItems: 'center',
	paddingBlock: '1',
	paddingInline: '2',
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.subtle',
	borderRadius: 'sm',
	fontFamily: 'mono',
	fontSize: 'xs',
	letterSpacing: '0.04em',
	color: 'text.default',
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
			{/* Issue #1266 (Proposal L) — the counter: the commission
			    desk is the workshop's front counter, pale wood under
			    the intake notice. */}
			<PageSection
				rhythm="hero"
				hero="statement"
				labelledBy="commission-hero-title"
				className={css({
					backgroundColor: 'workshop.benchPale',
					backgroundImage: workshopTextures.woodPale,
					backgroundSize: '240px 120px',
				})}
			>
				<WorkshopInk>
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
					<Cluster gap="2" className={css({ marginBlockStart: '6' })}>
						<Badge>Web 開発</Badge>
						<Badge>アプリケーション開発</Badge>
						<Badge>映像制作</Badge>
					</Cluster>
					{/* Issue #1341 — the intake status IS the protagonist
				    (the parked fact is why the page exists), so the hero
				    carries the same sentence the Status section below
				    expands. No new claim: the wording is the StatusSection
				    line verbatim, and the detail stays below. */}
					<p
						className={css({
							display: 'flex',
							alignItems: 'center',
							gap: '3',
							margin: '0',
							marginBlockStart: '8',
							fontFamily: 'sans',
							fontSize: 'lg',
							fontWeight: '600',
							color: 'text.default',
						})}
					>
						<StateMark kind="degraded" size="sm" />
						現在、制作依頼の受付は休止しています。
					</p>
				</WorkshopInk>
			</PageSection>
			<main id="main">
				<StatusSection />
				<ServicesSection />
				<ProcessSection />
				<RequirementsSection />
				<SoftwareSection />
				<ContactSection />
			</main>
		</>
	);
}

/**
 * The intake status — rendered first and unmissable. The wording is
 * bound to the parked fact in `src/about/data.ts`; if that fact
 * changes, this notice changes with it (same PR, same review).
 */
function StatusSection() {
	return (
		<PageSection labelledBy="commission-status-heading" separator>
			<SectionHeading
				id="commission-status-heading"
				eyebrow="Status"
				title="受付状況"
				titleEn="Intake status"
			/>
			{/* Issue #1266 (Proposal L) — the status panel is the shop's
			    suspended work-order tag: a stamped label names what the
			    panel IS before the state mark says what it means. */}
			<StencilTag className={css({ marginBlockStart: '6', display: 'inline-flex' })}>
				job ticket — intake suspended
			</StencilTag>
			<Panel
				variant="surface"
				padding="6"
				radius="md"
				data-testid="commission-status"
				className={css({ marginBlockStart: '3' })}
			>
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
		</PageSection>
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
				eyebrow="01 — Services"
				title="依頼できる内容"
				titleEn="What can be requested"
			/>
			<Grid columns={2} gap="10" className={css({ marginBlockStart: '10' })}>
				{COMMISSION_SERVICE_GROUPS.map((group, groupIndex) => (
					// Issue #1266 (Proposal L) — each service family is a
					// pinned spec sheet on the estimator's board: pin
					// fastener, alternating tilt so the board never
					// reads level.
					<PinnedArtifact
						key={group.id}
						fastener="pin"
						tilt={groupIndex % 2 === 0 ? -1.1 : 1.2}
						tone="paper"
					>
						<div>
							<h3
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
					</PinnedArtifact>
				))}
			</Grid>
		</PageSection>
	);
}

function ProcessSection() {
	// Issue #1266 design-fix — the request flow is the bench's
	// production line: six work-order slips clipped to the cutting
	// mat, each station tilted the way it was actually set down.
	// The `ol` keeps the sequence semantics; the tickets are the
	// physical treatment the hairline rows never had.
	return (
		<PageSection
			labelledBy="commission-process-heading"
			separator
			className={css({
				backgroundColor: 'workshop.mat',
				backgroundImage: workshopTextures.mat,
				backgroundSize: '48px 48px',
			})}
		>
			<WorkshopInk>
				<SectionHeading
					id="commission-process-heading"
					eyebrow="02 — Process"
					title="依頼の流れ"
					titleEn="How a request flows"
				/>
				<Grid
					as="ol"
					columns={3}
					gap="6"
					className={cx(
						listResetClassName,
						css({ margin: '0', marginBlockStart: '8', padding: '0' }),
					)}
				>
					{COMMISSION_STEPS.map((step, index) => (
						<li key={step.step}>
							<JobTicket
								tilt={index % 2 === 0 ? -0.9 : 0.9}
								tone={index % 2 === 0 ? 'paperShade' : 'paper'}
								className={css({ height: '100%' })}
							>
								<StencilTag>{`step ${String(step.step).padStart(2, '0')}`}</StencilTag>
								<h3
									className={css({
										margin: '0',
										marginBlockStart: '3',
										fontFamily: 'heading',
										fontSize: 'lg',
										fontWeight: '700',
										color: 'text.default',
									})}
								>
									{step.title}
								</h3>
								<p
									className={css({
										margin: '0',
										marginBlockStart: '2',
										fontFamily: 'sans',
										fontSize: 'sm',
										lineHeight: '1.6',
										color: 'text.muted',
									})}
								>
									{step.description}
								</p>
							</JobTicket>
						</li>
					))}
				</Grid>
			</WorkshopInk>
		</PageSection>
	);
}

function RequirementsSection() {
	return (
		<PageSection labelledBy="commission-requirements-heading" separator>
			<SectionHeading
				id="commission-requirements-heading"
				eyebrow="03 — Requirements"
				title="見積もりに必要な情報"
				titleEn="What an estimate needs"
			/>
			{/* Issue #1266 (Proposal L) — the estimate sheet is a job
			    ticket: the requirements list is what a work order asks
			    for, perforated stub and clip included. */}
			<JobTicket
				tilt={-0.7}
				tone="paper"
				className={css({ marginBlockStart: '6', maxWidth: '720px' })}
			>
				<p lang="ja" className={css(bodySansMdReset)}>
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
			</JobTicket>
		</PageSection>
	);
}

function SoftwareSection() {
	return (
		<PageSection
			labelledBy="commission-software-heading"
			separator
			tone="sunken"
			className={css({
				backgroundColor: 'workshop.benchPale',
				backgroundImage: workshopTextures.pegboard,
				backgroundSize: '96px 96px',
				// The pinned packets' tape strips overhang their cards
				// by design; on the two-up mobile grid the right column
				// sits close enough to the viewport edge that the
				// overhang became page-level horizontal scroll.
				overflowX: 'clip',
			})}
		>
			{/* The pegboard wall needs the workshop ink contract:
			    muted steps on `benchPale` fail AA without the rebind. */}
			<WorkshopInk>
				<SectionHeading
					id="commission-software-heading"
					eyebrow="04 — Software"
					title="使用ソフトウェア"
					titleEn="Software used"
				/>
				{/* Issue #1266 design-fix — the software wall is the
				    pegboard's hanging rail: each tool family is a
				    pinned packet (alternating stock and fastener so
				    the wall never reads level), and every tool name
				    is a stamped tag on the packet rather than another
				    line of muted prose. */}
				<Grid
					as="ul"
					columns={3}
					gap="6"
					className={cx(
						listResetClassName,
						css({ margin: '0', marginBlockStart: '8', padding: '0' }),
					)}
				>
					{COMMISSION_SOFTWARE.map((group, index) => (
						<li key={group.title}>
							<PinnedArtifact
								fastener={index % 2 === 0 ? 'pin' : 'tape'}
								edge={index % 2 === 0 ? 'top-left' : 'top-right'}
								tilt={index % 2 === 0 ? -1.1 : 1.2}
								tone={index % 2 === 0 ? 'paper' : 'paperShade'}
								className={css({ height: '100%' })}
							>
								<div>
									<StencilTag>{`kit ${String(index + 1).padStart(2, '0')}`}</StencilTag>
									<h3
										className={css({
											margin: '0',
											marginBlockStart: '3',
											fontFamily: 'heading',
											fontSize: 'lg',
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
									<ul
										className={cx(
											listResetClassName,
											css({
												display: 'flex',
												flexWrap: 'wrap',
												gap: '2',
												margin: '0',
												marginBlockStart: '4',
												padding: '0',
											}),
										)}
									>
										{group.tools.map((tool) => (
											<li key={tool}>
												<span className={toolTagClassName}>{tool}</span>
											</li>
										))}
									</ul>
								</div>
							</PinnedArtifact>
						</li>
					))}
				</Grid>
			</WorkshopInk>
		</PageSection>
	);
}

function ContactSection() {
	return (
		<PageSection labelledBy="commission-contact-heading" separator>
			<SectionHeading
				id="commission-contact-heading"
				eyebrow="05 — Contact"
				title="連絡方法"
				titleEn="How to reach"
			/>
			<Panel
				variant="plain"
				padding="6"
				radius="md"
				className={cx(hairlineBox, css({ marginBlockStart: '6', maxWidth: '720px' }))}
			>
				<p lang="ja" className={css(bodySansMdReset)}>
					連絡は
					<TextLink href="/contact">/contact</TextLink>
					に掲載している確認済みの窓口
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
		</PageSection>
	);
}
