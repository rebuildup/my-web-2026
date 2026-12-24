import { css, cx } from '../../styled-system/css';
import { SkipLink } from '../editorial/primitives/blocks/SkipLink.tsx';
import { PageSection } from '../editorial/primitives/blocks/scaffold/PageSection.tsx';
import { SectionHeading } from '../editorial/primitives/blocks/scaffold/SectionHeading.tsx';
import { ControlLink } from '../editorial/primitives/controls/ControlLink.tsx';
import { Panel } from '../editorial/primitives/feedback/Panel.tsx';
import { TextLink } from '../editorial/primitives/feedback/TextLink.tsx';
import { Stack, listResetClassName } from '../editorial/primitives/layout/Flow.tsx';
import { Grid } from '../editorial/primitives/layout/Grid.tsx';
import { cardTitleClassName } from '../editorial/primitives/type/card-title.ts';
import {
	bodySansMd,
	eyebrowMonoSm,
	noteSansMdPlain,
	noteSansSm,
	pageTitleHero,
} from '../editorial/primitives/type/shared-styles.ts';
import { PURPOSE_LABEL_JA } from './labels.ts';
import type { PublicContactChannel } from './public.ts';

export interface ContactPageProps {
	channels: readonly PublicContactChannel[];
}

/**
 * `/contact` page composition (Issue #103, rebuilt by Issue #1558).
 *
 * The page's job is one decision: 「この人には、どこから連絡するか」. Every
 * piece below serves it, and nothing else is on the page.
 *
 *   - One-line entry. The eyebrow carries the count, the `h1` names the
 *     page, one sentence says how to use it.
 *   - The routes as tiles (`Grid` + `Panel`, the /tools index shape):
 *     the whole tile is the link, so the target is the tile and not a
 *     link buried in it. Each tile shows the service name, the handle
 *     the visitor will recognise, and what the route is for.
 *   - One quieter band for the two neighbours this page must not
 *     duplicate: `/links` (the full account list) and `/commission`
 *     (commission intake). They are links, not summaries.
 *
 * What Issue #1558 removed from the page, and why
 * -----------------------------------------------
 * The owner re-reviewed the released build on 2026-12-24 and rejected
 * the result: the page was a verification ledger. It published
 * 「re-verified」, a per-row 「N 日前に検証」 line, a re-verification-due
 * notice, and a count of channels that could not be verified — internal
 * bookkeeping the visitor cannot act on — while the only route it
 * actually listed was the source repository of the page they were
 * reading. So:
 *
 *   - No date, no 「verified」 / 「要再検証」 label, no audit notice, no
 *     internal count. A route is on the page because the owner
 *     published it, and that is all the page says.
 *   - No repository as a contact route (owner decision, recorded in
 *     `channels.json`).
 *   - No repeated prices / terms from `/commission`, and no form: the
 *     page is a router to the places a conversation already happens.
 *
 * No JS interactivity. Fully static SSR.
 */
export function ContactPage({ channels }: ContactPageProps) {
	return (
		<>
			<SkipLink />
			<main id="main">
				<PageSection
					labelledBy="contact-hero-title"
					containerVariant="wide"
					data-section="contact"
					rhythm="hero"
				>
					<Stack gap="2" className={css({ maxWidth: 'measure' })}>
						<span className={css(eyebrowMonoSm, { color: 'text.muted' })}>
							Contact · {channels.length} 経路
						</span>
						<h1 id="contact-hero-title" className={css(pageTitleHero)}>
							連絡
						</h1>
						<p lang="ja" className={css(bodySansMd, { margin: '0', textWrap: 'pretty' })}>
							用件に合う経路を選んでください。いずれも本人が公開しているアカウントへ直接つながります。
						</p>
					</Stack>
				</PageSection>
				<PageSection labelledBy="contact-routes-heading" containerVariant="wide">
					<SectionHeading
						id="contact-routes-heading"
						title="経路"
						description="用件の近い順に並べています。タイルを選ぶと、そのアカウントが開きます。"
					/>
					{channels.length === 0 ? (
						<EmptyState />
					) : (
						<Grid
							as="ul"
							columns={4}
							gap="6"
							equalRows
							className={cx(listResetClassName, css({ marginBlockStart: '6' }))}
							data-testid="contact-channels"
						>
							{channels.map((channel) => (
								<ChannelTile key={channel.id} channel={channel} />
							))}
						</Grid>
					)}
				</PageSection>
				{/* The two neighbours, as links and not as summaries: /links
				    owns the account list, /commission owns the terms. */}
				<PageSection labelledBy="contact-elsewhere-heading" tone="sunken" containerVariant="wide">
					<SectionHeading id="contact-elsewhere-heading" title="ほかの入口" />
					<Stack gap="2" className={css({ marginBlockStart: '4', maxWidth: 'measure' })}>
						<p lang="ja" className={css(bodySansMd, { margin: '0' })}>
							公開しているアカウントをまとめて見るなら
							<TextLink href="/links">リンク一覧</TextLink>。
						</p>
						<p lang="ja" className={css(bodySansMd, { margin: '0' })}>
							仕事の依頼は
							<TextLink href="/commission">制作依頼</TextLink>
							に受付状況と進め方を書いています。
						</p>
						<p lang="ja" className={css(noteSansMdPlain, { color: 'text.muted' })}>
							メールアドレスと入力フォームは公開していません。返信は各アカウントで行います。
						</p>
					</Stack>
				</PageSection>
			</main>
		</>
	);
}

/**
 * The list item is chromeless; the Panel draws the card (DS-2 C-5).
 * Same card anatomy as the /tools index tiles.
 *
 * It is a single-cell GRID, not a flex row: a flex item's default
 * `flex: 0 1 auto` sizes the Panel to its content, so a tile whose
 * content is short (a name + a handle, no preview image) rendered 166px
 * wide inside a 238px track — the card floated in its column and the
 * four tiles stopped reading as a row. A grid item stretches to the
 * track by default, so the card owns the column whatever the content.
 */
const tileItem = css({ display: 'grid', minWidth: '0', height: '100%' });

const tilePanel = css({
	height: '100%',
	transitionProperty: 'border-color',
	transitionDuration: 'control',
	_hover: { borderColor: 'border.strong' },
	_focusWithin: { borderColor: 'border.focus' },
});

/** The anchor fills the tile; layout only, no control chrome (C-6). */
const tileLink = css({
	display: 'flex',
	flexDirection: 'column',
	gap: '2',
	flexGrow: '1',
	minWidth: '0',
	height: '100%',
	borderRadius: 'sm',
	textDecoration: 'none',
	color: 'text.default',
});

const tileTitle = cx(cardTitleClassName, css({ lineClamp: '2', overflowWrap: 'anywhere' }));

/** The handle is the thing a visitor recognises — mono, like Home's. */
const tileHandle = css(noteSansSm, {
	fontFamily: 'mono',
	color: 'text.muted',
	overflowWrap: 'anywhere',
});

/** The purpose line sits at the tile's foot, above the leave-site mark. */
const tileFoot = css({
	display: 'flex',
	alignItems: 'flex-end',
	justifyContent: 'space-between',
	gap: '2',
	marginBlockStart: 'auto',
	minWidth: '0',
});

const tilePurpose = css(noteSansSm, { color: 'text.default', textWrap: 'pretty' });

const tileArrow = css(noteSansSm, { color: 'text.muted', flexShrink: '0' });

function ChannelTile({ channel }: { channel: PublicContactChannel }) {
	return (
		<li data-channel-id={channel.id} className={tileItem}>
			<Panel variant="surface" frame radius="lg" padding="4" className={tilePanel}>
				{/* The accessible name is the tile's own text (service + handle
				    + purpose): WCAG 2.2 SC 2.5.3 forbids pinning a label that is
				    not part of the visible text. */}
				<ControlLink
					href={channel.url}
					rel="noopener noreferrer"
					target="_blank"
					data-testid="contact-channel-link"
					className={tileLink}
				>
					<span className={tileTitle}>{channel.label}</span>
					<span className={tileHandle}>{channel.handle}</span>
					<span className={tileFoot}>
						<span lang="ja" className={tilePurpose}>
							{PURPOSE_LABEL_JA[channel.purpose]}
						</span>
						{/* The leave-site mark: this tile opens another origin. */}
						<span aria-hidden="true" className={tileArrow}>
							↗
						</span>
					</span>
				</ControlLink>
			</Panel>
		</li>
	);
}

/**
 * No published route. Not an error state and not a count of anything —
 * a single sentence plus the one route that always exists.
 */
function EmptyState() {
	return (
		<Panel
			variant="surface"
			padding="10"
			data-testid="contact-empty"
			className={css({
				marginBlockStart: '6',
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
				掲載している連絡先はありません。公開しているアカウントは
				<TextLink href="/links">リンク一覧</TextLink>
				にまとめています。
			</p>
		</Panel>
	);
}
