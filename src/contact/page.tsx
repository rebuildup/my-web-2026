import { Fragment, type ReactNode } from 'react';
import { css, cx } from '../../styled-system/css';
import { Postcard, SpecimenSheet, StampMark } from '../editorial/field-notes';
import { listResetClassName } from '../editorial/primitives/Flow';
import { PageHero } from '../editorial/primitives/PageHero';
import { PageSection } from '../editorial/primitives/PageSection';
import { Panel } from '../editorial/primitives/Panel';
import { SectionHeading } from '../editorial/primitives/SectionHeading';
import { SkipLink } from '../editorial/primitives/SkipLink';
import { TextLink } from '../editorial/primitives/TextLink';
import { focusRing, noteMonoSm } from '../editorial/primitives/shared-styles';
import { PURPOSE_LABEL_EN, PURPOSE_LABEL_JA } from './labels';
import type { PublicContactChannel } from './public';

export interface ContactPageProps {
	channels: readonly PublicContactChannel[];
	/**
	 * When true the page renders the empty-state message instead
	 * of a list. Driven by the loader, not the data — the data
	 * path always passes through the display-validity gate first.
	 */
	empty: boolean;
	/**
	 * Active channels whose records cannot confirm verification
	 * (Issue #833). Distinguishes "no channels exist" from
	 * "channels exist but none are confirmable" in the empty state.
	 */
	unverifiableCount: number;
}

/**
 * `/contact` page composition (Issue #103; round-7 rebuild, Issue #1266).
 *
 * Round-7 review verdict: the round-6 page still showed the same
 * GitHub route three times — the hero route card, the channel ledger
 * row and the postcard's pointer — so "where do I write" had to be
 * reassembled by reading. The page now opens on ONE contact slip
 * (連絡票): every published channel is a slip row carrying its
 * 用途 / 窓口 / 確認状態 in a single sightline, and that slip IS the
 * channel list (`contact-channels` lives inside the hero section).
 *
 * The middle section no longer repeats the routes — it records HOW
 * the slip was assembled (the listing criteria and the verification
 * state), which is content the slip itself does not carry. The
 * postcard at the foot stays as the purpose-different supplement:
 * what to include when writing, not another route.
 *
 * Layout:
 *   - Hero: <h1> + the contact slip (the only route surface)
 *   - SectionHeading (eyebrow / title / description) + listing record
 *   - Postcard: 連絡時に添える要点
 *
 * Each slip row carries: label / label-en / purpose label (用途) /
 * external link with safe rel-target attrs / verification state.
 *
 * No JS interactivity. The page is fully static SSR.
 */
export function ContactPage({ channels, empty, unverifiableCount }: ContactPageProps) {
	return (
		<>
			<SkipLink />
			<PageHero
				labelledBy="contact-hero-title"
				eyebrow="FIELD LOG — CH.00 · /contact"
				title="Contact"
				description="連絡は冒頭の連絡票から。掲載しているのは実在が確認できた channel のみで、各行に用途・窓口・確認状態を添えています。"
			>
				<ContactSlip channels={channels} empty={empty} />
			</PageHero>
			<main id="main">
				<PageSection labelledBy="channels-heading">
					<SectionHeading
						id="channels-heading"
						eyebrow="01 — Record"
						title="掲載の記録"
						titleEn="Listing record"
						description="連絡票の各行がどう選ばれ、どう確認されているかの記録です。掲載は実在が確認できる channel に限り、最終確認から監査期間を過ぎた channel は再確認の注記付きで残ります。確認できない channel はこのページに出ません。"
						variant="default"
					/>
					{empty ? (
						<EmptyState unverifiable={unverifiableCount > 0} />
					) : (
						<>
							{channels.some((ch) => ch.audit === 'due') ? <AuditDueNotice /> : null}
							<ListingRecord channels={channels} />
						</>
					)}
				</PageSection>
				{/* Round-7 review (Issue #1266): the postcard is kept as
				    the supplementary欄 — what to attach when writing to
				    the slip's route — never a second listing of routes. */}
				<PageSection labelledBy="contact-postcard-heading" separator>
					<Postcard
						eyebrow="POST CARD — SUPPLEMENT"
						title="依頼・訂正の手紙"
						headingId="contact-postcard-heading"
						stamp="POST"
					>
						<p lang="ja">
							連絡票の窓口へ書くときに添えると役に立つ要点です。用件が曖昧でも、以下の3点が分かれば返信の的が絞れます。
						</p>
						<dl
							className={css({
								margin: '0',
								marginBlockStart: '4',
								display: 'grid',
								gridTemplateColumns: { base: '1fr', sm: 'auto 1fr' },
								columnGap: '4',
								rowGap: '2',
							})}
						>
							<dt className={css({ ...noteMonoSm, color: 'text.muted' })}>用件</dt>
							<dd className={css({ margin: '0', fontSize: 'sm' })}>
								何について連絡したいか — 質問・報告・依頼の別
							</dd>
							<dt className={css({ ...noteMonoSm, color: 'text.muted' })}>対象</dt>
							<dd className={css({ margin: '0', fontSize: 'sm' })}>
								関係する作品・機能・ページ（URL があれば正確に）
							</dd>
							<dt className={css({ ...noteMonoSm, color: 'text.muted' })}>再現条件</dt>
							<dd className={css({ margin: '0', fontSize: 'sm' })}>
								環境・手順・発生時期 — 不具合らしき内容のとき
							</dd>
						</dl>
						<p lang="ja">
							制作依頼の受付状況は <TextLink href="/commission">/commission</TextLink>
							、公開アカウントの一覧は <TextLink href="/links">/links</TextLink>
							にまとめています。掲載 channel 以外の連絡手段は現在公開していません。
						</p>
					</Postcard>
				</PageSection>
			</main>
		</>
	);
}

/**
 * The contact slip (round-7 review, Issue #1266): ONE sheet that IS
 * the channel list. Each row answers 「何について連絡できるか」
 * (用途)、「どこへ」(窓口) and 「どのくらい確かか」(確認状態) in a
 * single sightline — the three facts a visitor needs before
 * writing, in the order they need them.
 *
 * `data-testid="contact-channels"` and the per-row
 * `data-channel-id` / `contact-channel-link` hooks live here now:
 * the slip is the canonical record, so the e2e contract reads the
 * hero, not a second ledger below.
 */
function ContactSlip({
	channels,
	empty,
}: {
	channels: readonly PublicContactChannel[];
	empty: boolean;
}) {
	return (
		<div className={css({ marginBlockStart: '8' })}>
			<SpecimenSheet
				eyebrow="連絡票 — CONTACT SLIP"
				title="連絡票"
				titleLevel="h2"
				meta={empty ? '0 channel' : `${channels.length} channel 掲載`}
				tape="top-right"
				rotate={0.5}
			>
				{empty ? (
					<p
						className={css({
							margin: '0',
							fontFamily: 'sans',
							fontSize: 'sm',
							lineHeight: '1.6',
							color: 'text.muted',
						})}
					>
						連絡票は空です — 掲載 channel の有無は下の記録を確認してください。
					</p>
				) : (
					<>
						<ul
							data-testid="contact-channels"
							className={cx(
								listResetClassName,
								css({ margin: '0', display: 'flex', flexDirection: 'column' }),
							)}
						>
							{channels.map((ch, index) => (
								<SlipRow key={ch.id} channel={ch} first={index === 0} />
							))}
						</ul>
						<p
							className={css({
								margin: '0',
								marginBlockStart: '4',
								fontFamily: 'sans',
								fontSize: 'sm',
								lineHeight: '1.6',
								color: 'text.muted',
							})}
						>
							各行は「用途・窓口・確認状態」の3項目で構成 — 窓口のリンクが実際の連絡経路です。
						</p>
					</>
				)}
			</SpecimenSheet>
		</div>
	);
}

/**
 * One slip row: the channel's name and verification stamp on the
 * header line, then the three fields — 用途 / 窓口 / 確認状態 — as a
 * labelled record. The link carries the destination URL (broken at
 * path segments via `<wbr>`, Issue #300) so the route is readable
 * before the click.
 */
function SlipRow({ channel, first }: { channel: PublicContactChannel; first: boolean }) {
	const due = channel.audit === 'due';
	return (
		<li
			data-channel-id={channel.id}
			className={css({
				paddingBlock: '5',
				borderBlockStartWidth: first ? '0' : '1px',
				borderBlockStartStyle: 'solid',
				borderBlockStartColor: 'border.subtle',
			})}
		>
			{/* the index row's anchor target — kept from the round-5
			    directory grammar */}
			<span id={`contact-channel-${channel.id}`} className="sr-only" />
			<div
				className={css({
					display: 'flex',
					alignItems: 'baseline',
					justifyContent: 'space-between',
					gap: '3',
					flexWrap: 'wrap',
				})}
			>
				<p
					className={css({
						margin: '0',
						fontFamily: 'sans',
						fontSize: 'lg',
						fontWeight: '600',
						color: 'text.default',
						display: 'inline-flex',
						alignItems: 'baseline',
						gap: '2',
						flexWrap: 'wrap',
					})}
				>
					<span lang="ja">{channel.label}</span>
					<span lang="en" className={css(noteMonoSm)}>
						{channel.labelEn}
					</span>
				</p>
				<span aria-hidden="true">
					<StampMark flag={due ? 'important' : 'done'} rotate={-3}>
						{due ? '要再検証' : 'VERIFIED'}
					</StampMark>
				</span>
			</div>
			<dl
				className={css({
					margin: '0',
					marginBlockStart: '3',
					display: 'grid',
					gridTemplateColumns: {
						base: '1fr',
						md: 'minmax(0, 9rem) minmax(0, 1.6fr) minmax(0, 1fr)',
					},
					columnGap: '6',
					rowGap: '3',
				})}
			>
				<SlipField term="用途 / Purpose">
					<span lang="ja">{PURPOSE_LABEL_JA[channel.purpose]}</span>
					<span lang="en" className={css({ ...noteMonoSm, marginInlineStart: '2' })}>
						{PURPOSE_LABEL_EN[channel.purpose]}
					</span>
				</SlipField>
				<SlipField term="窓口 / Route">
					<a
						href={channel.url}
						rel="noopener noreferrer"
						target="_blank"
						data-testid="contact-channel-link"
						className={css({
							display: 'inline-flex',
							alignItems: 'baseline',
							gap: '2',
							flexWrap: 'wrap',
							fontFamily: 'sans',
							fontSize: 'md',
							fontWeight: '600',
							color: 'text.accent',
							textDecoration: 'underline',
							textUnderlineOffset: '0.18em',
							textDecorationThickness: '1px',
							_hover: { textDecorationThickness: '2px' },
							_focusVisible: focusRing,
						})}
					>
						<span className={css({ minWidth: '0' })}>
							<BrokenUrl url={channel.url} />
						</span>
						<span aria-hidden="true">↗</span>
					</a>
				</SlipField>
				<SlipField term="確認状態 / Status">
					<span className={css(noteMonoSm)}>{channelVerifiedLabel(channel)}</span>
				</SlipField>
			</dl>
		</li>
	);
}

/** One labelled field of the slip's 3-column record. */
function SlipField({ term, children }: { term: string; children: ReactNode }) {
	return (
		<div className={css({ minWidth: '0' })}>
			<dt className={css({ ...noteMonoSm, color: 'text.muted', margin: '0' })}>{term}</dt>
			<dd
				className={css({
					margin: '0',
					marginBlockStart: '1',
					fontFamily: 'sans',
					fontSize: 'md',
					lineHeight: '1.6',
					color: 'text.default',
				})}
			>
				{children}
			</dd>
		</div>
	);
}

/**
 * The middle section's non-duplicate content (round-7 review,
 * Issue #1266): the slip above carries the routes, so this block
 * records only what the slip does not say — how many channels are
 * listed and what state their verification is in.
 */
function ListingRecord({ channels }: { channels: readonly PublicContactChannel[] }) {
	const dueCount = channels.filter((ch) => ch.audit === 'due').length;
	return (
		<Panel
			as="div"
			variant="surface"
			padding="4"
			className={css({
				borderWidth: '1px',
				borderColor: 'border.subtle',
				borderStyle: 'solid',
			})}
		>
			<dl
				className={css({
					margin: '0',
					display: 'grid',
					gridTemplateColumns: { base: '1fr', sm: 'auto 1fr' },
					columnGap: '6',
					rowGap: '2',
				})}
			>
				<dt className={css({ ...noteMonoSm, color: 'text.muted' })}>掲載 channel</dt>
				<dd className={css({ margin: '0', fontSize: 'md' })}>
					{channels.length} 件 — 連絡票の行数と一致
				</dd>
				<dt className={css({ ...noteMonoSm, color: 'text.muted' })}>確認状態</dt>
				<dd className={css({ margin: '0', fontSize: 'md' })}>
					{dueCount === 0
						? 'すべて確認済み — VERIFIED'
						: `うち ${dueCount} 件に再確認の注記 — 最終確認から監査期間を経過`}
				</dd>
			</dl>
			<p
				className={css({
					margin: '0',
					marginBlockStart: '4',
					fontFamily: 'sans',
					fontSize: 'sm',
					lineHeight: '1.6',
					color: 'text.muted',
					textWrap: 'pretty',
				})}
			>
				経路の実在は確認済みの channel
				のみが残ります。監査期間を過ぎても削除はせず、注記だけを新しくします — 確認できない channel
				は掲載自体を止めます。
			</p>
		</Panel>
	);
}

/**
 * The channel's verification sentence — the single source the slip
 * row and any future record surface share, so the two can never
 * drift apart.
 */
function channelVerifiedLabel(channel: PublicContactChannel): string {
	const days = channel.verifiedDaysAgo;
	// Issue #833: a `due` channel was verified to exist but its
	// audit window has elapsed. It stays listed — date age alone
	// must not remove a real route — with an explicit
	// re-verification note instead of a freshness claim.
	if (channel.audit === 'due') {
		return `${days} 日前に最終確認・要再検証 / last verified ${days} day${days === 1 ? '' : 's'} ago — re-verification due`;
	}
	if (Number.isNaN(days)) {
		return '検証日を確認できません / verification date unavailable';
	}
	if (days < 0) {
		// Defensive only: `auditChannelState` reports a future
		// date as `unknown`, which never reaches the page.
		return '検証日が未来です / verification date is in the future';
	}
	return `${days} 日前に検証 / verified ${days} day${days === 1 ? '' : 's'} ago`;
}

/**
 * The URL rendered with `<wbr>` after each "/" — the same
 * path-segment break opportunity the ledger row uses (Issue #300:
 * `break-all` tore long links mid-segment). `<wbr>` keeps the
 * copyable text EXACTLY the URL.
 */
function BrokenUrl({ url }: { url: string }) {
	const segments = url.split('/');
	return (
		<>
			{segments.map((segment, index) => (
				<Fragment key={`${index}:${segment}`}>
					{index > 0 ? (
						<>
							/
							<wbr />
						</>
					) : null}
					{segment}
				</Fragment>
			))}
		</>
	);
}

function AuditDueNotice() {
	return (
		<Panel
			as="p"
			variant="surface"
			padding="4"
			data-testid="contact-audit-due"
			className={css({
				margin: '0',
				marginBlockEnd: '6',
				borderWidth: '1px',
				borderColor: 'border.subtle',
				borderStyle: 'solid',
				fontFamily: 'sans',
				fontSize: 'md',
				lineHeight: '1.6',
				color: 'text.muted',
			})}
		>
			最終確認から時間が経過した channel があります。
			経路の実在は確認済みですが、最新の状態は未確認です。
		</Panel>
	);
}

function EmptyState({ unverifiable }: { unverifiable: boolean }) {
	return (
		<Panel
			variant="surface"
			padding="10"
			data-testid="contact-empty"
			data-empty-reason={unverifiable ? 'unverifiable' : 'none'}
			className={css({
				borderWidth: '1px',
				borderColor: 'border.subtle',
				borderStyle: 'dashed',
				color: 'text.muted',
				fontFamily: 'sans',
				fontSize: 'md',
				lineHeight: '1.6',
			})}
		>
			<p lang="ja" className={css({ margin: '0' })}>
				{unverifiable
					? '現在、確認できる連絡先はありません。 記録されている channel は要再検証の状態のため掲載していません。 再開したときはこのページでお知らせします。'
					: '現在、掲載している連絡先はありません。再開したときはこのページでお知らせします。'}
			</p>
		</Panel>
	);
}
