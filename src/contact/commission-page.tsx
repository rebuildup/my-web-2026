import { css, cx } from '../../styled-system/css';
import { Badge } from '../editorial/primitives/Badge';
import { Cluster, Stack, listResetClassName } from '../editorial/primitives/Flow';
import { Grid } from '../editorial/primitives/Grid';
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
import { JobTicket, PinnedArtifact, StencilTag, WorkshopInk } from '../editorial/workshop';
import { workshopTextures } from '../editorial/workshop/textures';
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
	return (
		<PageSection labelledBy="commission-process-heading" separator>
			<SectionHeading
				id="commission-process-heading"
				eyebrow="02 — Process"
				title="依頼の流れ"
				titleEn="How a request flows"
			/>
			<Stack
				as="ol"
				gap="4"
				className={cx(listResetClassName, css({ marginBlockStart: '8', maxWidth: '720px' }))}
			>
				{COMMISSION_STEPS.map((step) => (
					<Panel
						as="li"
						key={step.step}
						variant="plain"
						padding="4"
						radius="md"
						className={cx(hairlineBox, css({ display: 'flex', gap: '4' }))}
					>
						<span
							aria-hidden="true"
							className={css({
								flexShrink: '0',
								width: '8',
								height: '8',
								display: 'inline-flex',
								alignItems: 'center',
								justifyContent: 'center',
								fontFamily: 'mono',
								fontSize: 'sm',
								fontWeight: '700',
								color: 'text.default',
								borderWidth: '1px',
								borderStyle: 'solid',
								borderColor: 'border.subtle',
								borderRadius: 'full',
							})}
						>
							{step.step}
						</span>
						<div>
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
						</div>
					</Panel>
				))}
			</Stack>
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
				<Grid columns={4} gap="6" className={css({ marginBlockStart: '8' })}>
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
		</PageSection>
	);
}
