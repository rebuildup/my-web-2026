import { Fragment } from 'react';
import { css, cx } from '../../../styled-system/css';
import { Divider } from '../../editorial/primitives/blocks/Divider.tsx';
import { PageSection } from '../../editorial/primitives/blocks/PageSection.tsx';
import { SectionHeading } from '../../editorial/primitives/blocks/SectionHeading.tsx';
import { Panel } from '../../editorial/primitives/feedback/Panel.tsx';
import { TextLink } from '../../editorial/primitives/feedback/TextLink.tsx';
import { Container } from '../../editorial/primitives/layout/Container.tsx';
import { Grid, GridItem } from '../../editorial/primitives/layout/Grid.tsx';
import { MaterialSymbol } from '../../editorial/primitives/media/Symbol.tsx';
import {
	ARROW_FORWARD_PATH,
	COMPUTER_PATH,
	INFO_PATH,
	PERSON_PATH,
	PUBLIC_PATH,
	TV_PATH,
} from '../../editorial/primitives/media/materialSymbolPaths.ts';
import {
	bodySansSmLoose,
	eyebrowMonoXs,
	focusRing,
	noteMonoSm,
	noteSansSm,
} from '../../editorial/primitives/type/shared-styles.ts';
import type { PublicDataLifecycleEntry } from '../../privacy/data-lifecycle.ts';
import type { PrivacyNoticeData } from './load.ts';

/**
 * The /privacy registry composition (Issue #1559).
 *
 * Why a second renderer exists
 * ----------------------------
 * `/privacy` is the dedicated data-lifecycle surface: it re-renders the
 * same published projection `PrivacyNotice` renders, but as a full
 * page. `PrivacyNotice` itself is left untouched because Home's footer
 * (`src/home/chrome/footer.tsx`, outside every page-refresh scope)
 * mounts it directly — restyling it there would redesign Home, which
 * the #1551 ledger forbids. This component therefore composes the
 * approved primitives (PageSection / SectionHeading / Panel / Grid /
 * Divider / Container / MaterialSymbol / TextLink) around the same
 * `PrivacyNoticeData` projection and owns the page shape only.
 *
 * Where the copy lives
 * --------------------
 * Every sentence comes from the projection — `entries` and
 * `deletionRequestChannel` — exactly as for `PrivacyNotice`. The
 * strings written in this file are structural glue only: section and
 * group headings, the per-question labels (保存項目 / 保持期間 / 削除 /
 * 外部送信 / 公開範囲 / 送信者 — the same labels the footer notice
 * prints) and counts derived from the entry list. No storage,
 * retention, deletion or transfer claim is authored here, so the
 * wording cannot drift from `src/privacy/data-lifecycle.ts`.
 *
 * Fail-closed publication
 * -----------------------
 * The filter already ran inside `getPrivacyNoticeData()`: what
 * arrives is exactly the approved set. This component renders the
 * entries it is given and adds nothing about the pending ones.
 *
 * Disclosure
 * ----------
 * The whole registry stays inside one native `<details open
 * id="data-notice">` — the anchor the compact pointers on the other
 * reaction surfaces link to (`/privacy#data-notice`) and the same
 * no-JS interaction the footer notice uses. It is open by default
 * because the registry IS the page's content.
 *
 * Language of parts
 * -----------------
 * Document language is `ja`, so every English passage is wrapped in
 * `lang="en"` and no Japanese passage is tagged — same contract as
 * `PrivacyNotice` (`src/i18n/locale/parts.ts`, SC 3.1.2).
 */

/** The registry ids that lead their group and carry a glyph. */
const LEAD_PANEL_ICON: Record<string, string> = {
	'actor-cookie': PERSON_PATH,
	'analytics-events': PUBLIC_PATH,
	'portfolio-video-embed': TV_PATH,
};

/** Per-entry track span on the 12-column grid, chosen by content volume. */
const LOCAL_SPAN: Record<string, number> = {
	'actor-cookie': 12,
	'reaction-rows': 6,
	access: 6,
	'discord-presence-snapshot': 6,
	'github-activity-snapshot': 6,
	'current-projects-signature': 6,
	'visit-trail': 6,
	'admin-auth': 12,
	'contact-surface': 12,
};

/** An unknown future entry falls back to a half-width panel. */
const DEFAULT_SPAN = 6;

/** Entries that store nothing render on the lighter `subtle` face. */
const EMPTY_STORE_IDS = new Set(['contact-surface']);

const iconSquareClass = css({
	display: 'inline-flex',
	alignItems: 'center',
	justifyContent: 'center',
	flexShrink: '0',
});

const entryTitleClass = css({
	margin: '0',
	fontFamily: 'heading',
	fontWeight: '700',
	fontSize: 'md',
	color: 'text.default',
	lineHeight: '1.4',
	textWrap: 'balance',
});

const fieldLabelClass = css(eyebrowMonoXs, { whiteSpace: 'nowrap' });

const fieldBodyClass = css({
	margin: '0',
	fontFamily: 'sans',
	fontSize: 'sm',
	lineHeight: '1.7',
	color: 'text.default',
});

const definitionListClass = css({
	margin: '0',
	display: 'grid',
	gridTemplateColumns: { base: '1fr', md: 'auto 1fr' },
	columnGap: '5',
	rowGap: '3',
	alignItems: 'baseline',
});

const disclosureClass = css({
	minWidth: '0',
	'&[open] [data-summary-marker]': { transform: 'rotate(90deg)' },
});

const summaryClass = css({
	display: 'block',
	cursor: 'pointer',
	listStyle: 'none',
	_focusVisible: focusRing,
	'&::-webkit-details-marker': { display: 'none' },
});

const summaryFaceClass = css({
	display: 'flex',
	alignItems: 'center',
	gap: '4',
	backgroundColor: 'bg.surface',
	borderRadius: 'md',
	padding: { base: '4', md: '6' },
});

const groupTitleClass = css({
	margin: '0',
	fontFamily: 'heading',
	fontWeight: '700',
	fontSize: 'md',
	color: 'text.default',
});

const chipListClass = css({
	margin: '0',
	marginBlockStart: '3',
	paddingInlineStart: '0',
	listStyle: 'none',
	display: 'flex',
	flexWrap: 'wrap',
	gap: '2',
});

/** One icon in its tinted square. */
function IconSquare({ d }: { d: string }) {
	return (
		<Panel as="span" variant="subtle" padding="2" radius="sm" className={iconSquareClass}>
			<MaterialSymbol d={d} size={20} />
		</Panel>
	);
}

/**
 * One bilingual `ja` + `lang="en"` passage pair, the unit every
 * registry sentence renders as.
 */
function Bilingual({ ja, en }: { ja: string; en: string }) {
	return (
		<>
			{ja}
			<span lang="en"> {en}</span>
		</>
	);
}

/** The five questions the registry answers, as one definition grid. */
function LifecycleFields({ entry }: { entry: PublicDataLifecycleEntry }) {
	const rows = [
		{ label: '保存項目:', text: entry.stores },
		{ label: '保持期間:', text: entry.retention.statement },
		{ label: '削除:', text: entry.deletion.statement },
		{ label: '外部送信:', text: entry.transfer.statement },
		{ label: '公開範囲:', text: entry.visibility },
	] as const;
	return (
		<dl className={definitionListClass}>
			{rows.map((row) => (
				<Fragment key={row.label}>
					<dt className={fieldLabelClass}>{row.label}</dt>
					<dd className={fieldBodyClass}>
						<Bilingual ja={row.text.ja} en={row.text.en} />
					</dd>
				</Fragment>
			))}
		</dl>
	);
}

/** The per-sender split (Issue #662), one lighter panel per sender. */
function SenderScopes({ entry }: { entry: PublicDataLifecycleEntry }) {
	if (entry.transfer.senders.length === 0) return null;
	return (
		<div
			className={css({
				marginBlockStart: '4',
				paddingBlockStart: '3',
				borderBlockStartWidth: '1px',
				borderBlockStartStyle: 'solid',
				borderBlockStartColor: 'border.subtle',
			})}
		>
			<p className={cx(fieldLabelClass, css({ margin: '0' }))}>送信者:</p>
			<Grid
				columns={entry.transfer.senders.length === 1 ? 1 : 2}
				gap="3"
				className={css({ marginBlockStart: '3' })}
			>
				{entry.transfer.senders.map((sender) => (
					<Panel key={sender.sender} variant="subtle" padding="3" radius="sm" as="div">
						<p className={css({ margin: '0' })}>
							<strong className={css({ fontWeight: '600', color: 'text.default' })}>
								<Bilingual ja={sender.label.ja} en={sender.label.en} />
							</strong>
						</p>
						<p className={cx(fieldBodyClass, css({ marginBlockStart: '2' }))}>
							<Bilingual ja={sender.statement.ja} en={sender.statement.en} />
						</p>
					</Panel>
				))}
			</Grid>
		</div>
	);
}

/**
 * One store's lifecycle panel. `data-lifecycle-id` is the contract
 * hook the served-document assertions key on; the `id` gives the
 * overview index panels an in-page target.
 */
function LifecyclePanel({ entry }: { entry: PublicDataLifecycleEntry }) {
	const leadIcon = LEAD_PANEL_ICON[entry.id];
	const compact = EMPTY_STORE_IDS.has(entry.id);
	return (
		<div
			id={`lifecycle-${entry.id}`}
			data-lifecycle-id={entry.id}
			className={css({ minWidth: '0' })}
		>
			<Panel
				as="article"
				variant={compact ? 'subtle' : 'surface'}
				padding={compact ? '4' : '6'}
				radius={compact ? 'sm' : 'md'}
			>
				<header className={css({ display: 'flex', alignItems: 'center', gap: '3' })}>
					{leadIcon ? <IconSquare d={leadIcon} /> : null}
					<h3 className={entryTitleClass}>
						<Bilingual ja={entry.label.ja} en={entry.label.en} />
					</h3>
				</header>
				<div className={css({ marginBlockStart: '4' })}>
					<LifecycleFields entry={entry} />
				</div>
				<SenderScopes entry={entry} />
			</Panel>
		</div>
	);
}

/**
 * The overview index: one lighter panel per group, counting its
 * entries and linking to each panel below (the 視線誘導 into the
 * registry).
 */
function GroupIndexPanel({
	entries,
	icon,
	title,
}: {
	entries: readonly PublicDataLifecycleEntry[];
	icon: string;
	title: string;
}) {
	return (
		<Panel variant="subtle" padding="4" radius="md" as="div">
			<header className={css({ display: 'flex', alignItems: 'center', gap: '3' })}>
				<IconSquare d={icon} />
				<h3
					className={css({
						margin: '0',
						fontFamily: 'sans',
						fontWeight: '600',
						fontSize: 'sm',
						color: 'text.default',
					})}
				>
					{title}
				</h3>
				<span className={css(noteMonoSm, { marginInlineStart: 'auto', whiteSpace: 'nowrap' })}>
					{entries.length} 件
				</span>
			</header>
			<ul className={chipListClass}>
				{entries.map((entry) => (
					<li key={entry.id}>
						<TextLink href={`#lifecycle-${entry.id}`}>{entry.label.ja}</TextLink>
					</li>
				))}
			</ul>
		</Panel>
	);
}

/**
 * The /privacy page body: the lead-in (the one deletion-request
 * statement the platform can honestly make, plus the two-group index)
 * and the full registry inside the `data-notice` disclosure, grouped
 * by whether data leaves the deployment.
 *
 * The grouping is derived, not authored: the registry's own send-scope
 * rule (Issue #662) makes `transfer.senders.length > 0` the exact
 * boundary of "something leaves this deployment", so the split can
 * never disagree with the entries it groups.
 */
export function PrivacyRegistry({ entries, deletionRequestChannel }: PrivacyNoticeData) {
	const local = entries.filter((entry) => entry.transfer.senders.length === 0);
	const outbound = entries.filter((entry) => entry.transfer.senders.length > 0);
	return (
		<>
			<PageSection labelledBy="privacy-summary-title" rhythm="body" containerVariant="default">
				<SectionHeading id="privacy-summary-title" eyebrow="最初に" title="要点" variant="spread">
					<div className={css({ display: 'grid', gap: '4', minWidth: '0' })}>
						<Panel variant="surface" padding="6" radius="md">
							<header className={css({ display: 'flex', alignItems: 'center', gap: '3' })}>
								<IconSquare d={INFO_PATH} />
								<h3
									className={css({
										margin: '0',
										fontFamily: 'sans',
										fontWeight: '600',
										fontSize: 'sm',
										color: 'text.default',
									})}
								>
									削除について
								</h3>
							</header>
							<p
								className={css(bodySansSmLoose, {
									margin: '0',
									marginBlockStart: '3',
									color: 'text.default',
								})}
							>
								<Bilingual
									ja={deletionRequestChannel.statement.ja}
									en={deletionRequestChannel.statement.en}
								/>
							</p>
						</Panel>
						<Grid template="12" gap="4">
							<GridItem span={{ base: 12, md: 6 }}>
								<GroupIndexPanel
									entries={local}
									icon={COMPUTER_PATH}
									title="このサイトの中で完結するもの"
								/>
							</GridItem>
							<GridItem span={{ base: 12, md: 6 }}>
								<GroupIndexPanel
									entries={outbound}
									icon={PUBLIC_PATH}
									title="このサイトの外へ出るもの"
								/>
							</GridItem>
						</Grid>
					</div>
				</SectionHeading>
			</PageSection>
			<details open id="data-notice" className={disclosureClass}>
				<summary className={summaryClass}>
					<Container variant="default">
						<div className={summaryFaceClass}>
							<span className={css(noteSansSm)}>
								データと保持期間 / <span lang="en">Data and retention</span>
							</span>
							<h2
								id="privacy-registry-title"
								className={css({
									margin: '0',
									fontFamily: 'heading',
									fontWeight: '700',
									fontSize: { base: 'lg', md: 'xl' },
									lineHeight: '1.4',
									color: 'text.default',
								})}
							>
								保存しているデータとその扱い
							</h2>
							<span
								data-summary-marker=""
								aria-hidden="true"
								className={css({
									display: 'inline-flex',
									marginInlineStart: 'auto',
									color: 'text.muted',
								})}
							>
								<MaterialSymbol d={ARROW_FORWARD_PATH} size={20} />
							</span>
						</div>
					</Container>
				</summary>
				<PageSection
					labelledBy="privacy-registry-title"
					rhythm="body"
					tone="sunken"
					containerVariant="default"
				>
					<section aria-label="このサイトの中で完結するもの" className={css({ minWidth: '0' })}>
						<h3 className={groupTitleClass}>このサイトの中で完結するもの</h3>
						<Grid template="12" gap="4" className={css({ marginBlockStart: '4' })}>
							{local.map((entry) => (
								<GridItem
									key={entry.id}
									span={{ base: 12, md: LOCAL_SPAN[entry.id] ?? DEFAULT_SPAN }}
								>
									<LifecyclePanel entry={entry} />
								</GridItem>
							))}
						</Grid>
					</section>
					<Divider decorative className={css({ marginBlock: '6' })} />
					<section aria-label="このサイトの外へ出るもの" className={css({ minWidth: '0' })}>
						<h3 className={groupTitleClass}>このサイトの外へ出るもの</h3>
						<Grid template="12" gap="4" className={css({ marginBlockStart: '4' })}>
							{outbound.map((entry) => (
								<GridItem key={entry.id} span={{ base: 12 }}>
									<LifecyclePanel entry={entry} />
								</GridItem>
							))}
						</Grid>
					</section>
				</PageSection>
			</details>
		</>
	);
}
