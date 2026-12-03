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
import { CueTag, FilmFramePlate, PerforationRails, TimecodeChip } from '../editorial/screening';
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
				<Cluster gap="2" className={css({ marginBlockStart: '6' })}>
					<Badge>Web 開発</Badge>
					<Badge>アプリケーション開発</Badge>
					<Badge>映像制作</Badge>
				</Cluster>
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
				{/* Issue #1266 design-fix — the eye flow is scope →
				    estimate → contact: the service repertoire leads, the
				    estimate inputs and the request flow follow, contact
				    closes the argument, and the software credits roll
				    LAST as the page's end-credit (the "Credits" cue
				    already named it that). */}
				<ServicesSection />
				<ProcessSection />
				<RequirementsSection />
				<ContactSection />
				<SoftwareSection />
			</main>
		</>
	);
}

/**
 * The offering families sit on classification fields (Issue #1266
 * design-fix): `development` on the code field, `video` on the
 * design field. The map is keyed by the data's own `id`, and an
 * unmapped group falls back to the design field rather than
 * rendering untoned.
 */
const SERVICE_FIELD_TONE: Record<string, 'field.code' | 'field.design'> = {
	development: 'field.code',
	video: 'field.design',
};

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
			{/* The repertoire runs as one strip: the service groups are
			    the frames, sprocket rails on both edges (Issue #1266
			    design expansion). Issue #1266 design-fix — the two
			    offering families (development / video) are the page's
			    centerpiece, so each sits on its own classification
			    field: `field.code` for the engineering side,
			    `field.design` for the moving-image side. The field
			    tones rebind ink to the measured on-colour role, so the
			    panels carry their own contrast contract. */}
			<PerforationRails className={css({ marginBlockStart: '10' })}>
				<Grid columns={2} gap="10" equalRows className={css({ paddingBlock: '8' })}>
					{COMMISSION_SERVICE_GROUPS.map((group) => (
						<Panel
							key={group.id}
							variant={SERVICE_FIELD_TONE[group.id] ?? 'field.design'}
							padding="10"
							radius="lg"
							className={css({ height: '100%' })}
						>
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
						</Panel>
					))}
				</Grid>
			</PerforationRails>
		</PageSection>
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
			<CueTag
				index={3}
				label="House rules"
				timecodeSeed={95}
				className={css({ marginBlockEnd: '4' })}
			/>
			<SectionHeading
				id="commission-requirements-heading"
				eyebrow="03 — Requirements"
				title="見積もりに必要な情報"
				titleEn="What an estimate needs"
			/>
			<Panel
				variant="plain"
				padding="6"
				radius="md"
				className={cx(hairlineBox, css({ marginBlockStart: '6', maxWidth: '720px' }))}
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
			</Panel>
		</PageSection>
	);
}

function SoftwareSection() {
	return (
		<PageSection labelledBy="commission-software-heading" separator tone="sunken">
			<CueTag
				index={5}
				label="Credits"
				timecodeSeed={96}
				className={css({ marginBlockEnd: '4' })}
			/>
			<SectionHeading
				id="commission-software-heading"
				eyebrow="05 — Software"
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

function ContactSection() {
	return (
		<PageSection labelledBy="commission-contact-heading" separator>
			<CueTag
				index={4}
				label="Box office"
				timecodeSeed={97}
				className={css({ marginBlockEnd: '4' })}
			/>
			<SectionHeading
				id="commission-contact-heading"
				eyebrow="04 — Contact"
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
