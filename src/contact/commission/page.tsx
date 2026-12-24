import { css, cx } from '../../../styled-system/css';
import { SkipLink } from '../../editorial/primitives/blocks/SkipLink.tsx';
import { PageHero } from '../../editorial/primitives/blocks/scaffold/PageHero.tsx';
import { PageSection } from '../../editorial/primitives/blocks/scaffold/PageSection.tsx';
import { SectionHeading } from '../../editorial/primitives/blocks/scaffold/SectionHeading.tsx';
import { Badge } from '../../editorial/primitives/controls/Badge.tsx';
import { Button } from '../../editorial/primitives/controls/Button.tsx';
import { STEP_MARKER } from '../../editorial/primitives/controls/compact-surfaces.ts';
import { Panel } from '../../editorial/primitives/feedback/Panel.tsx';
import { StateMark } from '../../editorial/primitives/feedback/StateMark.tsx';
import { TextLink } from '../../editorial/primitives/feedback/TextLink.tsx';
import { Cluster, Stack, listResetClassName } from '../../editorial/primitives/layout/Flow.tsx';
import { Grid, GridItem } from '../../editorial/primitives/layout/Grid.tsx';
import { MaterialSymbol } from '../../editorial/primitives/media/Symbol.tsx';
import { MAIL_PATH } from '../../editorial/primitives/media/materialSymbolNavPaths.ts';
import {
	bodySansMdReset,
	noteMonoSm,
	noteSansSm,
	noteSansSmBare,
} from '../../editorial/primitives/type/shared-styles.ts';
import {
	COMMISSION_REQUIREMENTS,
	COMMISSION_SERVICE_GROUPS,
	COMMISSION_SOFTWARE,
	COMMISSION_STEPS,
} from './logic.ts';

/**
 * `/commission` page composition (Issue #1568 — the Home-tone
 * rework of the #390 status contract; parked intake per #368/#369).
 *
 * Information design (round-4 basis, #1551)
 * -----------------------------------------
 * The page's visit purpose is a CHECK, not an application: a
 * visitor considering a commission confirms (1) whether intake is
 * open, (2) what can be requested, and (3) how to reach the owner
 * when it reopens. The commission mode is `parked` in the approved
 * `/about` narrative (`src/about/profile/data.ts` `future.parked`),
 * so the page publishes no form, no prices and no "request now"
 * affordance anywhere — the STATUS is the protagonist, and it
 * renders in the hero band's right column where an application
 * page would put its CTA.
 *
 *   - **Hero band** (PageHero, the #1553 Home band basis): the
 *     title block states what the page covers and the aside panel
 *     states the parked status with the two live pointers
 *     (/portfolio for 実績, /contact for 連絡) — the same
 *     "contract in the band" composition /contact uses, so the two
 *     adjacent surfaces read as one system.
 *   - **Services** (the substance): the two requestable groups sit
 *     on ONE white-panel beat with a deliberate scale difference —
 *     開発 (the 4-row inventory with item lists) takes 7 of 12
 *     tracks, 映像 (the 4 compact entries) takes 5 — 主役大 +
 *     補助小, never a uniform 2-column box row.
 *   - **Process**: the six steps render as a NODE TIMELINE (axis +
 *     numbered nodes, the round-3 sanctioned 図式) — not six equal
 *     boxes, which re-created the stacking anti-pattern.
 *   - **Requirements / Software**: both stay bare text on the
 *     ground tone (background continuity is the default) — a
 *     numbered 2-column checklist and a compact inline inventory.
 *     No plane after every heading.
 *   - **Contact** (the operation): the single white panel the
 *     closing section earns, carrying the /contact button and the
 *     honest boundary notes (no e-mail address, no meetings, no
 *     published prices).
 *
 * Facts are unchanged from #390: no prices, no estimate calculator,
 * no intake form, no response-time claims, no e-mail addresses.
 * Contact routes live in `src/contact/channels.json` behind the
 * fail-closed freshness gate; this page links to `/contact`, it
 * does not restate an address.
 */

/** One in-panel entry row (services): hairline above, first is flush. */
function panelRow(index: number) {
	return index > 0
		? css({
				marginBlockStart: '4',
				paddingBlockStart: '4',
				borderBlockStartWidth: '1px',
				borderBlockStartStyle: 'solid',
				borderBlockStartColor: 'border.subtle',
			})
		: undefined;
}

/** A group heading inside a panel (JA half + muted EN half). */
function PanelGroupTitle({ title, titleEn }: { title: string; titleEn: string }) {
	return (
		<h3 className={css({ margin: '0', fontFamily: 'heading', fontSize: 'lg', fontWeight: '700' })}>
			{title}
			<span lang="en" className={css(noteMonoSm, { marginInlineStart: '2' })}>
				{titleEn}
			</span>
		</h3>
	);
}

/**
 * The hero's right-column panel: the parked status and the two live
 * pointers, as labelled rows instead of a bare paragraph (every
 * link states WHAT it is for). `data-testid="commission-status"`
 * keeps the #390 status hook the page contract pins.
 */
function StatusPanel() {
	return (
		<Panel variant="surface" padding="4" radius="md" data-testid="commission-status">
			<p
				lang="ja"
				className={css({
					display: 'flex',
					alignItems: 'center',
					gap: '3',
					margin: '0',
					fontFamily: 'sans',
					fontSize: 'md',
					fontWeight: '600',
				})}
			>
				<StateMark kind="degraded" size="sm" />
				現在、制作依頼の受付は休止しています。
			</p>
			<Stack as="ul" gap="3" className={cx(listResetClassName, css({ marginBlockStart: '4' }))}>
				<li className={css(noteSansSm)}>
					<span lang="ja" className={css({ fontWeight: '600' })}>
						制作実績
					</span>
					<TextLink href="/portfolio">/portfolio</TextLink>
					で公開しています。
				</li>
				<li className={css(noteSansSm)}>
					<span lang="ja" className={css({ fontWeight: '600' })}>
						連絡先
					</span>
					受付を再開した場合は、このページと
					<TextLink href="/contact">/contact</TextLink>
					の掲載 channel でお知らせします。
				</li>
			</Stack>
			<p lang="ja" className={css(noteSansSmBare, { margin: '0', marginBlockStart: '3' })}>
				休止中のため、依頼フォームや料金表は公開していません。
			</p>
		</Panel>
	);
}

/**
 * The page's substance. The two service groups share ONE white-panel
 * beat with a deliberate scale difference (開発 7 tracks / 映像 5
 * tracks) and different inner shapes — the development side is a
 * hairline-row inventory with item lists, the video side a compact
 * entry list — so the pair never reads as two equal boxes.
 */
function ServicesSection() {
	const [development, video] = COMMISSION_SERVICE_GROUPS;
	if (!development || !video) {
		throw new Error('CommissionPage: service groups are incomplete');
	}
	return (
		<PageSection rhythm="feature" labelledBy="commission-services-heading" name="services">
			<SectionHeading
				id="commission-services-heading"
				eyebrow="Services"
				title="依頼できる内容"
				titleEn="What can be requested"
				description="受付休止中も、依頼の範囲は変わりません。開発は 4 種類、映像は 4 種類を受け付けられます。"
			/>
			<Grid template="12" gap="4">
				<GridItem span={{ base: 12, md: 12, lg: 7 }}>
					<Panel as="div" variant="surface" padding="6" radius="md">
						<PanelGroupTitle title={development.title} titleEn={development.titleEn} />
						<Stack
							as="ul"
							gap="0"
							className={cx(listResetClassName, css({ marginBlockStart: '5' }))}
						>
							{development.services.map((service, index) => (
								<li key={service.title} className={panelRow(index)}>
									<div className={css({ fontFamily: 'sans', fontSize: 'md', fontWeight: '600' })}>
										{service.title}
									</div>
									{service.items ? (
										<Cluster
											as="ul"
											gap="2"
											className={cx(
												listResetClassName,
												css({ marginBlockStart: '2', rowGap: '1' }),
											)}
										>
											{service.items.map((item) => (
												<li key={item} className={css(noteSansSmBare)}>
													{item}
												</li>
											))}
										</Cluster>
									) : null}
								</li>
							))}
						</Stack>
					</Panel>
				</GridItem>
				<GridItem span={{ base: 12, md: 12, lg: 5 }}>
					<Panel as="div" variant="surface" padding="6" radius="md">
						<PanelGroupTitle title={video.title} titleEn={video.titleEn} />
						<Stack
							as="ul"
							gap="0"
							className={cx(listResetClassName, css({ marginBlockStart: '5' }))}
						>
							{video.services.map((service, index) => (
								<li key={service.title} className={panelRow(index)}>
									<div className={css({ fontFamily: 'sans', fontSize: 'md', fontWeight: '600' })}>
										{service.title}
									</div>
									{service.description ? (
										<p
											lang="ja"
											className={css({ margin: '0', marginBlockStart: '1', ...noteSansSmBare })}
										>
											{service.description}
										</p>
									) : null}
								</li>
							))}
						</Stack>
					</Panel>
				</GridItem>
			</Grid>
		</PageSection>
	);
}

/**
 * The six-step flow as a 図式 — two compositions, not one stretched.
 *
 * A phone gets the node timeline: one vertical axis, one numbered node per
 * step, the step text beside it. The six steps are short (a title and a
 * one-line note), so the same single column on a wide viewport left half of
 * the reading measure empty and read as scroll fatigue — the "mobile stack
 * carried into PC" pattern #1551 requirement 2 names. From `md` the flow is a
 * 3 × 2 map: the number sits above its step and the axis is gone, because the
 * numbers already carry the order (Issue #1568).
 */
const processListClass = css({
	position: 'relative',
	// The axis exists only where the steps are stacked; from `md` the numbers
	// carry the order on their own. The track preset comes from `Grid`
	// (`columns={5}` = 1 / 2 / 3), so the list layout is not restated here
	// (C-5).
	_before: {
		content: '""',
		position: 'absolute',
		insetInlineStart: '13px',
		top: '12px',
		bottom: '12px',
		borderInlineStartWidth: '1px',
		borderInlineStartStyle: 'solid',
		borderInlineStartColor: 'border.subtle',
		display: { base: 'block', md: 'none' },
	},
});

const processStepClass = css({
	position: 'relative',
	display: { base: 'flex', md: 'grid' },
	alignItems: { base: 'flex-start' },
	gridTemplateColumns: { md: 'auto' },
	gap: { base: '4', md: '2' },
	minWidth: '0',
});

function ProcessSection() {
	return (
		<PageSection rhythm="body" labelledBy="commission-process-heading" name="process">
			<SectionHeading
				id="commission-process-heading"
				eyebrow="Process"
				title="依頼の流れ"
				titleEn="How a request flows"
				description="受付再開後の進め方です。見積もりの後に制作が始まり、レビューを経て納品します。"
			/>
			<Grid
				as="ol"
				data-testid="commission-steps"
				columns={5}
				gap="6"
				rowGap="10"
				className={cx(listResetClassName, processListClass)}
			>
				{COMMISSION_STEPS.map((step) => (
					<li key={step.step} className={processStepClass}>
						<span aria-hidden="true" className={css(STEP_MARKER)}>
							{step.step}
						</span>
						<div>
							<div
								lang="ja"
								className={css({ fontFamily: 'sans', fontSize: 'md', fontWeight: '600' })}
							>
								{step.title}
							</div>
							<p
								lang="ja"
								className={css({ margin: '0', marginBlockStart: '1', ...noteSansSmBare })}
							>
								{step.description}
							</p>
						</div>
					</li>
				))}
			</Grid>
		</PageSection>
	);
}

/**
 * What an estimate needs — a numbered checklist on the bare ground
 * tone (background continuity; the checklist needs no box). Two
 * columns on PC, one on SP.
 */
function RequirementsSection() {
	return (
		<PageSection rhythm="body" labelledBy="commission-requirements-heading" name="requirements">
			<SectionHeading
				id="commission-requirements-heading"
				eyebrow="Requirements"
				title="見積もりに必要な情報"
				titleEn="What an estimate needs"
				description="受付再開後、依頼時に以下を伺います。事前にそろえておくと相談が進めやすくなります。"
			/>
			<Grid as="ol" columns={2} gap={{ base: '3', md: '6' }} className={listResetClassName}>
				{COMMISSION_REQUIREMENTS.map((item, index) => (
					<li
						key={item}
						className={css({ display: 'flex', gap: '3', alignItems: 'baseline', minWidth: '0' })}
					>
						<span
							aria-hidden="true"
							className={css({ ...noteMonoSm, flexShrink: '0', color: 'text.muted' })}
						>
							{String(index + 1).padStart(2, '0')}
						</span>
						<span lang="ja" className={css(bodySansMdReset)}>
							{item}
						</span>
					</li>
				))}
			</Grid>
			<p lang="ja" className={css(noteSansSmBare, { margin: '0', marginBlockStart: '4' })}>
				場合によっては、追加で音源やイラスト、曲名などを伺うことがあります。
			</p>
		</PageSection>
	);
}

/**
 * The software inventory — a compact reference on the bare ground
 * tone: one small heading + one inline tool line per group, instead
 * of a uniform card grid.
 */
function SoftwareSection() {
	return (
		<PageSection rhythm="body" labelledBy="commission-software-heading" name="software">
			<SectionHeading
				id="commission-software-heading"
				eyebrow="Software"
				title="使用ソフトウェア"
				titleEn="Software used"
			/>
			<Grid columns={2} gap={{ base: '4', md: '6' }}>
				{COMMISSION_SOFTWARE.map((group) => (
					<div key={group.title} className={css({ minWidth: '0' })}>
						<h3
							className={css({
								margin: '0',
								fontFamily: 'sans',
								fontSize: 'sm',
								fontWeight: '700',
							})}
						>
							{group.title}
							<span lang="en" className={css(noteMonoSm, { marginInlineStart: '2' })}>
								{group.titleEn}
							</span>
						</h3>
						<p lang="en" className={css({ margin: '0', marginBlockStart: '1', ...noteMonoSm })}>
							{group.tools.join(' / ')}
						</p>
					</div>
				))}
			</Grid>
		</PageSection>
	);
}

/**
 * The closing operation: the one plane the page's next action earns.
 * The button leads to /contact; the boundary notes (no e-mail
 * address, no meetings, no published prices) sit beside it.
 */
function ContactSection() {
	return (
		<PageSection rhythm="closing" labelledBy="commission-contact-heading" name="contact">
			<SectionHeading
				id="commission-contact-heading"
				eyebrow="Contact"
				title="連絡方法"
				titleEn="How to reach"
			/>
			<Panel
				variant="surface"
				padding="6"
				radius="md"
				data-testid="commission-contact"
				className={css({ maxWidth: '720px' })}
			>
				<Button
					as="a"
					href="/contact"
					variant="secondary"
					frame="subtle"
					icon={<MaterialSymbol d={MAIL_PATH} size={14} />}
				>
					お問い合わせ channel を確認する
				</Button>
				<p lang="ja" className={css(bodySansMdReset, { margin: '0', marginBlockStart: '4' })}>
					連絡は
					<TextLink href="/contact">/contact</TextLink>
					に掲載している連絡経路 から行います。このページにはメールアドレスを直接掲載していません。
				</p>
				<p lang="ja" className={css(noteSansSmBare, { margin: '0', marginBlockStart: '3' })}>
					通話などでのミーティングの対応は行っていません。料金は公開していません。受付再開後、依頼内容に応じて個別にお見積もりします。
				</p>
			</Panel>
		</PageSection>
	);
}

export function CommissionPage() {
	return (
		<>
			<SkipLink />
			{/* The hero carries the page's only <h1>, so it sits inside the main
			    landmark (a reader navigating by landmark otherwise reached the
			    service sections without meeting the title). */}
			<main id="main">
				<PageHero
					labelledBy="commission-hero-title"
					eyebrow="my-web-2026 · /commission"
					title="制作依頼"
					titleEn="Commission"
					description="Web 開発・アプリケーション開発・映像制作の依頼についての案内です。現在の受付状況と、依頼できる範囲・進め方を掲載しています。"
					asideLabel="受付状況 / Intake status"
					aside={<StatusPanel />}
				>
					{/* Issue #1298 — the entry names the three service domains
				    up front so the suspended-intake status reads as "this
				    scope, currently paused" rather than a dead end. */}
					<Cluster gap="2" className={css({ marginBlockStart: '6' })}>
						<Badge>Web 開発</Badge>
						<Badge>アプリケーション開発</Badge>
						<Badge>映像制作</Badge>
					</Cluster>
				</PageHero>
				<ServicesSection />
				<ProcessSection />
				<RequirementsSection />
				<SoftwareSection />
				<ContactSection />
			</main>
		</>
	);
}
