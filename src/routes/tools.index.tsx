import { createFileRoute } from '@tanstack/react-router';
import { css } from '../../styled-system/css';
import { PublicNav } from '../editorial/menu';
import { breadcrumbsChrome } from '../editorial/menu/Breadcrumbs.styles.ts';
import { BreadcrumbJsonLd, Breadcrumbs } from '../editorial/menu/Breadcrumbs.tsx';
import { PageSection } from '../editorial/primitives/blocks/scaffold/PageSection.tsx';
import { Badge } from '../editorial/primitives/controls/Badge.tsx';
import { ControlLink } from '../editorial/primitives/controls/ControlLink.tsx';
import { Panel } from '../editorial/primitives/feedback/Panel.tsx';
import { Container } from '../editorial/primitives/layout/Container.tsx';
import { listResetClassName } from '../editorial/primitives/layout/Flow.tsx';
import { Grid } from '../editorial/primitives/layout/Grid.tsx';
import { MaterialSymbol } from '../editorial/primitives/media/Symbol.tsx';
import {
	ARROW_FORWARD_PATH,
	CODE_BRACKETS_PATH,
	INFO_PATH,
	SPORTS_ESPORTS_PATH,
} from '../editorial/primitives/media/materialSymbolPaths.ts';
import {
	CALCULATE_PATH,
	CODE_PATH,
	EDIT_NOTE_PATH,
	EXTENSION_PATH,
	FUNCTIONS_PATH,
	HISTORY_EDU_PATH,
	KEYBOARD_PATH,
	MAIL_PATH,
	MENU_BOOK_PATH,
	MIC_PATH,
	MOTION_PATH,
	MOVIE_PATH,
	PALETTE_PATH,
	QR_CODE_2_PATH,
	TEXT_FIELDS_PATH,
	TIMER_PATH,
} from '../editorial/primitives/media/materialSymbolToolPaths.ts';
import {
	gridMin,
	noteMonoSm,
	noteSansMd,
	pageTitle,
} from '../editorial/primitives/type/shared-styles.ts';
import { PrivacyNoticeCompact } from '../home/privacy/compact.tsx';
import { getCompactPrivacyNotice } from '../home/privacy/load.ts';
import { getHomeReactions } from '../home/public.ts';
import { ReactionsWidget } from '../home/reactions/widget.tsx';
import { listToolIndexEntries } from '../tools/public.ts';
import type { ToolIndexEntry } from '../tools/public.ts';

/**
 * `/tools` — the Tool Registry index (Issues #195, #300, #785).
 *
 * Issue #195 (2026-09-29) flipped the show-all policy: the index lists
 * every manifest entry, not just the embeddable subset, so a visitor
 * sees the whole roadmap. `host_disabled` Tools render as a
 * non-interactive row with a 「準備中」 badge.
 *
 * Issue #1560 (2026-12) recomposes the page in the Home tone under the
 * approved round-3/round-4 rules (#1551, owner comment 7883927867; round-4
 * audit re-submission): the mechanical 「01 — / 02 —」 eyebrow numbering is
 * gone, the hero's aside count box is folded into the header as a quiet
 * mono note, and the flat 2-column equal-row card grid becomes a FACETED
 * directory:
 *
 *   - The visit purpose is 「目的のツールへ即座に到達すること」. The page's
 *     operative split is by what the visitor wants to DO (つくる /
 *     書く・学ぶ / 日常の作業 / 遊ぶ), regrouping the page-local
 *     `TOOL_TAGS` classification for reach. The round-4 audit's reach
 *     condition is answered at the TOP of the list: a quiet chip row
 *     under the header jumps straight to each purpose facet (the same
 *     approved `ControlLink variant="chip"` entry face Home's related
 *     links carry), so the purpose's Tool is reachable in one step
 *     from the page top.
 *   - One row face for EVERY entry (round-4 audit: the featured card
 *     face's 2-column repeats — the leftover card on PC, the unaligned
 *     half-row panels, and the SP large-thumbnail repetition — were the
 *     NO-GO; a box-type switch is not a hierarchy). The 主役/補助
 *     relationship lives INSIDE the row: the 主役 is the Tool's real
 *     screen (the committed `/tool-previews/*.webp` capture, the mark
 *     the visitor judges actual use by), the 補助 is the name + fine
 *     tag + one-line purpose text. The rows sit on ONE white Panel per
 *     facet (the audited compact idiom — the facet boundary), stacked
 *     full-width so the facet edges align and no entry is isolated;
 *     every entry keeps its whole-row link (機能・状態・全件到達は保護).
 *     The row's INTERNAL arrangement is responsive (2026-12-23 audit,
 *     PR #1605): on PC the audited 120px-thumbnail horizontal row
 *     stands; on SP the row stacks — capture at full row width on top,
 *     name + tag, then the description at full row width — because the
 *     fixed side-by-side layout squeezed the description into a
 *     ~150px column and every row grew tall while carrying almost no
 *     readable text per line. The face (one whole-row link on one
 *     Panel per facet) is identical on both breakpoints; no new
 *     primitive, no box-type switch.
 *   - Rhythm: the facet step (heading + count) → the entry rows share
 *     one title baseline per facet on the Panel; three whitespace tiers
 *     (Home beat between sections, heading→Panel gap, the Panel's own
 *     padding). No full-bleed lines; no new primitives (PageSection /
 *     Panel / Grid / ControlLink / Badge / MaterialSymbol only).
 */

export const Route = createFileRoute('/tools/')({
	loader: async () => {
		// Parallel reads (same shape as the #785 rebuild): the index
		// needs the registry split plus the page chrome data.
		const [{ available, planned }, reactions, privacyNotice] = await Promise.all([
			listToolIndexEntries(),
			getHomeReactions({ data: { target: 'tools-index' } }),
			// Issue #370 — compact data-notice pointer for the reaction
			// surface below (see `src/routes/about.tsx`).
			getCompactPrivacyNotice(),
		]);
		return { available, planned, reactions, privacyNotice };
	},
	head: () => {
		const title = 'Tools — my-web-2026';
		const description =
			'ブラウザで動く小さなツールの一覧。各ツールの内容と、開けるかどうかが分かります。';
		const url = 'https://rebuildup.dev/tools';
		return {
			meta: [
				{ title },
				{ name: 'description', content: description },
				{ property: 'og:type', content: 'website' },
				{ property: 'og:title', content: title },
				{ property: 'og:description', content: description },
				{ property: 'og:url', content: url },
				{ name: 'twitter:card', content: 'summary' },
			],
			// Issue #418: the index declares its own canonical so the Tool
			// registry has a preferred URL. Issue #420 makes the same link
			// the sitemap entry's target; the per-Tool shells stay
			// `noindex` and out of the sitemap (see `src/routes/index.tsx`).
			links: [{ rel: 'canonical', href: url }],
		};
	},
	component: ToolsIndexRoute,
});

/**
 * One glyph per Tool, so a card is identifiable before it is read.
 * The paths come from `material-symbol-tool-paths.ts`, the module that
 * belongs to THIS route alone (Issue #823): the Tools glyph set must
 * not be reachable from the client entry shell, or every route would
 * download path data it never draws. `extension` is the explicit
 * fallback for a manifest entry nobody has classified yet — a new Tool
 * renders, it just is not mislabelled.
 */
const TOOL_ICONS: Readonly<Record<string, string>> = {
	prototype: KEYBOARD_PATH,
	readmark: MENU_BOOK_PATH,
	'text-counter': TEXT_FIELDS_PATH,
	'color-palette': PALETTE_PATH,
	'sequential-png-preview': MOTION_PATH,
	svg2tsx: CODE_PATH,
	'business-mail-block': MAIL_PATH,
	'code-type-p5': MOVIE_PATH,
	fillgen: EDIT_NOTE_PATH,
	'qr-generator': QR_CODE_2_PATH,
	pomodoro: TIMER_PATH,
	'history-quiz': HISTORY_EDU_PATH,
	'pi-game': CALCULATE_PATH,
	'ae-expression': FUNCTIONS_PATH,
	'mic-level': MIC_PATH,
};

/** The glyph an unclassified Tool renders. */
const FALLBACK_TOOL_ICON = EXTENSION_PATH;

/**
 * Fine-grained category tags (Issue #1298 — the audit's 「カテゴリ手がかり
 * なし」 finding). The manifest carries no category field, so the tags are a
 * committed editorial classification living with the page that draws them —
 * same pattern as `TOOL_ICONS` above. A slug missing from the map renders no
 * tag rather than a guessed one. The FACETS below regroup these tags into
 * the page's four visit-purpose facets; the fine tag stays on the entry, so
 * the facet step and the entry step answer different questions.
 */
const TOOL_TAGS: Readonly<Record<string, string>> = {
	prototype: 'ゲーム',
	readmark: '文書',
	'text-counter': 'テキスト',
	'color-palette': 'カラー',
	'sequential-png-preview': 'メディア',
	svg2tsx: 'コード',
	'business-mail-block': 'ビジネス',
	'code-type-p5': '学習',
	fillgen: '教材',
	'qr-generator': 'ユーティリティ',
	pomodoro: '生産性',
	'history-quiz': '学習',
	'pi-game': 'ゲーム',
	'ae-expression': '動画',
	'mic-level': 'オーディオ',
};

/**
 * Screens, for the Tools whose screen explains them better than a
 * sentence does. Each file is generated by
 * `scripts/capture/design/previews.mjs` and recorded in
 * `quality/licensing/license-inventory.json`. In the round-4 row face
 * the capture is the row's identification mark (主役) sitting INSIDE
 * the whole-row link: the row's own visible text (name + one-line
 * purpose) already names the Tool, so the image is decorative
 * (`alt=""` — the alt text a card face needed would otherwise leak
 * into the link's accessible name, the Label-in-Name defect Issue
 * #718 fixed; the axe scan on `/tools` caught it, Issue #785). A
 * slug missing from the map falls back to the icon tile.
 *
 * `readmark` returned with the Issue #786 fix: its then-sandboxed
 * frame used to stop on 「読み込み中…」 (an opaque-origin frame is
 * denied every storage API): a picture of a broken screen is worse
 * than no picture, and the owner's rule is that an image may not be
 * faked. The fix was the upstream storage-free redesign
 * (rebuildup/readmark ADR-0008 — no browser storage at all), which
 * made its screen real again, so the capture script shoots it like
 * any other target.
 *
 * `/tools/<slug>/` is the Tool's OWN artifact namespace: the
 * deploy-artifact gates compare the built `tools/**` file set with
 * the copied one exactly (`scripts/sync-cf/build-output.mjs`,
 * `scripts/verify/cf-output.mjs`), so a host-rendered thumbnail
 * must not sit in that tree — the previews live in their own
 * namespace instead.
 */
const TOOL_PREVIEWS: Readonly<Record<string, string>> = {
	prototype: '/tool-previews/prototype.webp',
	readmark: '/tool-previews/readmark.webp',
	'color-palette': '/tool-previews/color-palette.webp',
	'qr-generator': '/tool-previews/qr-generator.webp',
	'text-counter': '/tool-previews/text-counter.webp',
	'sequential-png-preview': '/tool-previews/sequential-png-preview.webp',
	svg2tsx: '/tool-previews/svg2tsx.webp',
	'business-mail-block': '/tool-previews/business-mail-block.webp',
	'ae-expression': '/tool-previews/ae-expression.webp',
	pomodoro: '/tool-previews/pomodoro.webp',
	'pi-game': '/tool-previews/pi-game.webp',
	fillgen: '/tool-previews/fillgen.webp',
	'code-type-p5': '/tool-previews/code-type-p5.webp',
	'history-quiz': '/tool-previews/history-quiz.webp',
	'mic-level': '/tool-previews/mic-level.webp',
};

/**
 * The page's visit-purpose facets. Each slug appears in exactly one facet;
 * `groupByFacets` sends a manifest entry this map does not know to an
 * 「その他」 group instead of dropping it, so the index can never silently
 * hide a shipped Tool. The grouping is a page-local editorial decision
 * (Issue #1560): it regroups `TOOL_TAGS` for reach, and the fine tag stays
 * on the entry. Round 4: the facets share ONE row face — the facet step
 * differs only in its heading, never in a box type (the featured/compact
 * box switch was the round-4 NO-GO).
 */
const TOOL_FACETS: readonly {
	readonly id: string;
	readonly icon: string;
	readonly label: string;
	readonly labelEn: string;
	readonly slugs: readonly string[];
}[] = [
	{
		id: 'create',
		icon: CODE_BRACKETS_PATH,
		label: 'つくる',
		labelEn: 'Create',
		slugs: ['color-palette', 'sequential-png-preview', 'svg2tsx', 'code-type-p5', 'ae-expression'],
	},
	{
		id: 'write',
		icon: MENU_BOOK_PATH,
		label: '書く・学ぶ',
		labelEn: 'Write & learn',
		slugs: ['text-counter', 'readmark', 'business-mail-block', 'fillgen', 'history-quiz'],
	},
	{
		id: 'daily',
		icon: INFO_PATH,
		label: '日常の作業',
		labelEn: 'Everyday',
		slugs: ['qr-generator', 'pomodoro', 'mic-level'],
	},
	{
		id: 'play',
		icon: SPORTS_ESPORTS_PATH,
		label: '遊ぶ',
		labelEn: 'Play',
		slugs: ['prototype', 'pi-game'],
	},
];

interface ToolFacetGroup {
	readonly id: string;
	readonly icon: string;
	readonly label: string;
	readonly labelEn: string;
	readonly tools: ToolIndexEntry[];
}

/**
 * Partition the registry's available list into the facet groups, keeping the
 * manifest's complete list intact (this route IS the enumeration surface —
 * ADR-0022 C-8): every entry lands in exactly one group and a slug no facet
 * knows forms the trailing 「その他」 group. Plain loops, so the only
 * unbounded enumerations on this page stay the two catalogue maps below.
 */
function groupByFacets(available: readonly ToolIndexEntry[]): ToolFacetGroup[] {
	const groups: ToolFacetGroup[] = [];
	for (const facet of TOOL_FACETS) {
		groups.push({
			id: facet.id,
			icon: facet.icon,
			label: facet.label,
			labelEn: facet.labelEn,
			tools: [],
		});
	}
	let other: ToolFacetGroup | null = null;
	for (const tool of available) {
		const index = TOOL_FACETS.findIndex((facet) => facet.slugs.includes(tool.slug));
		if (index === -1) {
			other ??= {
				id: 'other',
				icon: FALLBACK_TOOL_ICON,
				label: 'その他',
				labelEn: 'Other',
				tools: [],
			};
			other.tools.push(tool);
		} else {
			groups[index].tools.push(tool);
		}
	}
	if (other) groups.push(other);
	return groups.filter((group) => group.tools.length > 0);
}

function ToolsIndexRoute() {
	const { available, planned, reactions, privacyNotice } = Route.useLoaderData();
	const facets = groupByFacets(available);
	return (
		<>
			<PublicNav />
			<Breadcrumbs className={breadcrumbsChrome} />
			<BreadcrumbJsonLd />
			{/* The header is text on Home's ground — the counts are a quiet
			    mono note in the header (the old hero aside repeated the
			    catalogue split as a boxed dl, a second inventory face the
			    entries below already answer). */}
			<main id="main" className={css({ paddingBlock: { base: '6', md: '10' } })}>
				<Container variant="wide">
					<div className={css({ display: 'grid', gap: { base: '6', lg: '8' } })}>
						<header className={css({ display: 'grid', gap: '2' })}>
							<h1 lang="ja" className={css(pageTitle)}>
								ツール
							</h1>
							<p lang="ja" className={css(noteSansMd, { maxWidth: '640px' })}>
								ブラウザだけで動く小さなツールを、開けるものと準備中のものに分けて並べています。各ツールは独立した
								repository で開発し、同じ origin から配信しています。
							</p>
							<p lang="ja" className={css(noteMonoSm)}>
								公開 {available.length} 本 ・ 準備中 {planned.length} 本
							</p>
						</header>
						{facets.length > 0 ? (
							// The round-4 reach entry: from the page top, one step to
							// the purpose facet. The chips are the approved Home
							// related-link face (`ControlLink variant="chip"`), NOT a
							// new coloured box: quiet at rest, `bg.subtle` tint on
							// hover, focus ring tucked inside. Anchor targets are
							// the facet headings below.
							<nav aria-label="目的から辿る" className={css({ minWidth: '0' })}>
								<div className={css({ display: 'flex', flexWrap: 'wrap', gap: '2' })}>
									{facets.map((facet) => (
										<ControlLink key={facet.id} variant="chip" href={`#tools-facet-${facet.id}`}>
											{facet.label}
										</ControlLink>
									))}
								</div>
							</nav>
						) : null}
						{available.length === 0 && planned.length === 0 ? (
							<p lang="ja" className={css(noteSansMd)}>
								登録されているツールはまだありません。
							</p>
						) : null}
						{facets.length > 0
							? // The facet enumeration — one section per visit purpose,
								// stacked full-width on Home's beat (PageSection owns
								// the section rhythm; no 2-column card grid and no
								// half-row panels, whose unaligned edges and leftover
								// card were the round-4 NO-GO). The facet steps carry
								// no per-entry targets; the entries inside each
								// section do, at their call site below.
								facets.map((facet) => <ToolsFacetSection key={facet.id} facet={facet} />)
							: null}
						{planned.length > 0 ? (
							<PageSection rhythm="body" labelledBy="tools-planned-heading" containerVariant="wide">
								<h2 id="tools-planned-heading" lang="ja" className={facetHeading}>
									<MaterialSymbol
										d={TIMER_PATH}
										size={16}
										className={css({ color: 'text.muted', flexShrink: '0' })}
									/>
									準備中
									<span lang="en" className={css(noteMonoSm)}>
										In preparation · {planned.length} 件
									</span>
								</h2>
								<Panel padding="4" radius="md">
									<Grid as="ul" columns={1} columnGap="6" rowGap="4" className={listResetClassName}>
										{/* The waiting-Tool enumeration — the second unbounded
										    catalogue map of this page. A waiting row is
										    deliberately NOT a link (the prod-smoke row probe
										    treats any anchor on it as a misclassification), so it
										    shares the row anatomy without the whole-row
										    pointer the facet rows above bind. */}
										{planned.map((tool) => (
											<PlannedToolItem key={tool.slug} tool={tool} />
										))}
									</Grid>
								</Panel>
							</PageSection>
						) : null}
						<ReactionsWidget data={reactions} />
						{/* Issue #1298 — the legal pointer is page chrome, not a
						    closing band: `bare` renders the one notice line inside
						    the canonical container instead of a second full-width
						    padded section (same treatment as `about` on #1296). */}
						<div className={css({ paddingBlock: '8' })}>
							<Container>
								<PrivacyNoticeCompact {...privacyNotice} bare />
							</Container>
						</div>
					</div>
				</Container>
			</main>
		</>
	);
}

/**
 * One facet of the catalogue (round 4): the facet heading, then the
 * facet's entries as ONE row face on one white Panel — the audited
 * compact idiom, now full-width and identical across facets (the
 * audited page's featured-card / compact-row box switch was the
 * round-4 NO-GO: a type change is not a hierarchy, and the SP
 * large-thumbnail repetition plus the PC leftover card were its
 * product). The 主役/補助 relationship lives INSIDE the uniform row:
 * the 主役 is the Tool's real screen (the committed
 * `/tool-previews/*.webp` capture — the mark the visitor judges
 * actual use by), the 補助 is the name + fine tag + one-line purpose
 * text. The row is one whole-entry
 * `ControlLink` whose accessible name is the entry's own visible text
 * (WCAG 2.2 SC 2.5.3 Label in Name — the `label-content-name-mismatch`
 * defect Issue #718 fixed on the home capability links; the axe scan on
 * `/tools` caught it, Issue #785).
 */
function ToolsFacetSection({ facet }: { facet: ToolFacetGroup }) {
	return (
		<PageSection rhythm="body" labelledBy={`tools-facet-${facet.id}`} containerVariant="wide">
			<h2 id={`tools-facet-${facet.id}`} lang="ja" className={facetHeading}>
				<MaterialSymbol
					d={facet.icon}
					size={16}
					className={css({ color: 'text.muted', flexShrink: '0' })}
				/>
				{facet.label}
				<span lang="en" className={css(noteMonoSm)}>
					{facet.labelEn} · {facet.tools.length} 件
				</span>
			</h2>
			<Panel padding="4" radius="md">
				<Grid as="ul" columns={1} columnGap="6" rowGap="4" className={listResetClassName}>
					{facet.tools.map((tool) => (
						<ToolRow key={tool.slug} tool={tool} href={`/tools/${tool.slug}`} />
					))}
				</Grid>
			</Panel>
		</PageSection>
	);
}

const facetHeading = css({
	margin: '0',
	display: 'flex',
	alignItems: 'center',
	gap: '2',
	fontFamily: 'heading',
	fontSize: 'lg',
	fontWeight: '700',
	lineHeight: '1.4',
	color: 'text.default',
});

const rowItem = css(gridMin);

/**
 * One icon tile — the FALLBACK leading mark for the rare Tool with no
 * committed capture (every current entry has one, so the tile renders only
 * for a future unclassified Tool). `aspectRatio` (not a fixed block-size
 * declaration) keeps the tile square without pairing the surface fill with
 * a block-size property — the fill is the tile's classification, not a
 * hand-drawn band.
 */
const iconTile = css({
	display: 'grid',
	placeItems: 'center',
	flexShrink: '0',
	width: '9',
	aspectRatio: '1',
	borderRadius: 'sm',
	backgroundColor: 'bg.subtle',
	color: 'text.default',
});

const toolTitleBase = css.raw({
	fontFamily: 'heading',
	fontWeight: '700',
	color: 'text.default',
	lineHeight: '1.25',
	letterSpacing: '-0.01em',
	// Declared on the element rather than inside the row's `_hover`
	// block: the offset only has an effect once the hover rule draws the
	// underline, and a static declaration is one plain utility instead of
	// a second compound `:hover [data-tool-title]` selector (~78 B of
	// shared CSS for the same rendering).
	textUnderlineOffset: '3px',
});

const rowTitleText = css(toolTitleBase, { fontSize: 'md' });

/**
 * The row's real-screen mark (round-4 主役). The audit on the SP
 * screenshot (PR #1605, 2026-12-23) found the fixed 120px thumbnail +
 * side text squeezed the description into a ~150px column on SP390 —
 * every line wrapped four or five times, so each row grew tall while
 * carrying almost no readable information per line. The fix is
 * responsive LAYOUT ONLY, and it is one-directional:
 *
 *   - SP (base): the row STACKS — the capture leads at the row's full
 *     width with the committed capture's own 1200:669 ratio (no crop,
 *     no fixed height: the height follows from the width the panel
 *     gives it), then the name + fine tag, then the description at
 *     full row width. The 主役 gets the width to actually show the
 *     Tool, and the 補助 text stops being a sliver.
 *   - PC (md+): the audited fixed 120 × 68 mark and the horizontal
 *     row are UNCHANGED — the approved PC composition is not touched.
 *
 * Every row still shares one mark size per breakpoint, so the
 * directory's baseline stays on one line and the facet's rows scan as
 * a table. The fill is `bg.subtle` (not a border) and `borderRadius`
 * matches the media primitive. No `srcset`: this repository has no
 * image-variant pipeline, so inventing one here would promise
 * renditions the delivery surface cannot produce.
 */
const rowThumb = css({
	display: 'block',
	flexShrink: '0',
	borderRadius: 'sm',
	backgroundColor: 'bg.subtle',
	objectFit: 'cover',
	width: '100%',
	aspectRatio: '1200 / 669',
	md: {
		width: '120px',
		height: '68px',
		aspectRatio: 'auto',
	},
});

const titleRow = css({
	display: 'flex',
	alignItems: 'center',
	gap: '2',
	minWidth: '0',
	// Wrap (not clip) when name + tags exceed the line — on SP390 the
	// waiting rows' name + two badges can exceed one line. On PC the
	// row has enough width and never wraps, so the audited PC layout
	// is unchanged.
	flexWrap: 'wrap',
	rowGap: '1',
});

const rowLink = css({
	display: 'flex',
	// SP (base): the row stacks (capture → name → description, each at
	// full row width — see `rowThumb`). PC (md+): the audited
	// horizontal row, unchanged.
	flexDirection: 'column',
	alignItems: 'stretch',
	gap: '2',
	minWidth: '0',
	paddingBlock: '1',
	md: {
		flexDirection: 'row',
		alignItems: 'flex-start',
		gap: '3',
	},
	_hover: {
		'& [data-tool-title]': {
			textDecoration: 'underline',
		},
	},
});

const rowBody = css({
	display: 'grid',
	gap: '1',
	minWidth: '0',
});

const rowDescription = css({
	fontFamily: 'sans',
	fontSize: 'sm',
	color: 'text.muted',
	lineHeight: '1.6',
});

const rowArrow = css({
	flexShrink: '0',
	marginInlineStart: 'auto',
	color: 'text.muted',
	rotate: '-45deg',
	// SP: in the stacked row the arrow closes the card at its
	// bottom-right corner (the whole surface is the tap target; the
	// arrow keeps marking it as one). PC: the row's far right, as
	// audited. `alignSelf` (not a `display` override) because the
	// glyph primitive owns its own `display`.
	alignSelf: { base: 'flex-end', md: 'auto' },
});

function ToolRow({ tool, href }: { tool: ToolIndexEntry; href: string }) {
	const icon = TOOL_ICONS[tool.slug] ?? FALLBACK_TOOL_ICON;
	const preview = TOOL_PREVIEWS[tool.slug];
	// No `data-tool-state` on an OPEN row: the attribute is the disabled
	// marker the prod-smoke row-classification probe reads
	// (`browser/prod/smoke.spec.ts`), and it treats "linked kind" as "carries
	// a /tools/<slug> anchor and NO state attribute". A state value on
	// this row would read there as a misclassified row even though
	// nothing is disabled.
	return (
		<li data-tool-slug={tool.slug} className={rowItem}>
			{/* The accessible name comes from the row's own visible text, NOT
			    from `aria-labelledby`/`aria-label`; the real-screen mark is
			    decorative (`alt=""`) because the row's text already names the
			    Tool — the same Label-in-Name rule Issues #718/#785 fixed. */}
			<ControlLink href={href} className={rowLink}>
				{preview ? (
					<img alt="" className={rowThumb} decoding="async" loading="lazy" src={preview} />
				) : (
					<span className={iconTile}>
						<MaterialSymbol d={icon} size={20} />
					</span>
				)}
				<span className={rowBody}>
					<span className={titleRow}>
						<span data-tool-title className={rowTitleText}>
							{tool.display_name}
						</span>
						{TOOL_TAGS[tool.slug] ? (
							<Badge className={css({ flexShrink: '0', fontFamily: 'mono' })}>
								{TOOL_TAGS[tool.slug]}
							</Badge>
						) : null}
					</span>
					<span className={rowDescription}>{tool.description_ja}</span>
				</span>
				<MaterialSymbol className={rowArrow} d={ARROW_FORWARD_PATH} size={16} />
			</ControlLink>
		</li>
	);
}

function PlannedToolItem({ tool }: { tool: ToolIndexEntry }) {
	const icon = TOOL_ICONS[tool.slug] ?? FALLBACK_TOOL_ICON;
	return (
		// A waiting row is deliberately NOT a link (the prod-smoke row probe
		// treats any anchor on it as a misclassification), so it shares the row
		// anatomy without a `ControlLink` and without the arrow.
		<li data-tool-slug={tool.slug} data-tool-state="host_disabled" className={rowItem}>
			<span className={titleRow}>
				<span className={iconTile}>
					<MaterialSymbol d={icon} size={20} />
				</span>
				<span data-tool-title className={rowTitleText}>
					{tool.display_name}
				</span>
				{TOOL_TAGS[tool.slug] ? (
					<Badge className={css({ flexShrink: '0', fontFamily: 'mono' })}>
						{TOOL_TAGS[tool.slug]}
					</Badge>
				) : null}
				{/* `data-tool-badge` is the hook browser/tools/index.spec.ts
				    asserts a host_disabled row by (Issue #195); the
				    visible word stays Japanese. */}
				<Badge
					data-tool-badge="coming-soon"
					className={css({ flexShrink: '0', fontFamily: 'mono', letterSpacing: '0.06em' })}
				>
					準備中
				</Badge>
			</span>
			<span className={rowDescription}>{tool.description_ja}</span>
		</li>
	);
}
