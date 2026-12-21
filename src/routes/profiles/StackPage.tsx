import { Fragment } from 'react';
import { css, cx } from '../../../styled-system/css';
import { CodeBlock, DataTable, type TableRow } from '../../editorial/blocks/table.tsx';
import { SkipLink } from '../../editorial/primitives/blocks/SkipLink.tsx';
import { Badge } from '../../editorial/primitives/controls/Badge.tsx';
import { Button } from '../../editorial/primitives/controls/Button.tsx';
import { Disclosure } from '../../editorial/primitives/controls/Disclosure.tsx';
import { Panel } from '../../editorial/primitives/feedback/Panel.tsx';
import { TextLink } from '../../editorial/primitives/feedback/TextLink.tsx';
import { Cluster, Stack, listResetClassName } from '../../editorial/primitives/layout/Flow.tsx';
import { MaterialSymbol } from '../../editorial/primitives/media/Symbol.tsx';
import { ARROW_FORWARD_PATH } from '../../editorial/primitives/media/materialSymbolPaths.ts';
import {
	bodySansMd,
	emphasisDefault,
	noteSansSm,
	noteSansXsBody,
	vStackGap1,
} from '../../editorial/primitives/type/shared-styles.ts';
import { BIOME_SETTINGS_COLUMNS } from './biomeSettingsTable.ts';
import type { StackItemView, StackPageData, StackSectionView } from './resolve.ts';
import type { StackCheckStatus, StackFactRow } from './stack.ts';

/**
 * `/stack` page composition (Issue #381, information redesign Issue
 * #1595).
 *
 * Presentation only — the article data lives in `stack.ts` and the
 * resolved versions arrive through the route loader (`load.ts`), so
 * this component renders exactly what the server resolved and never
 * re-derives a fact.
 *
 * Round-4 re-submission (Issue #1595). The previous round stacked one
 * white panel per section, each repeating full prose, evidence links
 * and code blocks — an 8,900px (PC) / 14,500px (SP) vertical wall.
 * This version reads as two movements on the Home route's column:
 *
 *   1. Overview  — everything a first pass needs, no click:
 *      a. Hero: title, lede, stat chips.
 *      b. Section anchor chips (移動 layer of the hierarchy).
 *      c. Run figure: the request path (edge runtime → app
 *         framework → data) as three labelled nodes — the site
 *         structure diagram, the page's primary figure.
 *      d. Icon plane: the committed 48-skill inventory as two
 *         colour icon lanes, with the /about division stated.
 *   2. Catalog   — the adopted stack on the continuous ground (no
 *      per-section white panels). Each item keeps ONE visible line
 *      of role (name + version + 責務) and collapses 採用理由,
 *      evidence links, code samples, verification verdicts and the
 *      case-study hook behind a single per-item Disclosure —
 *      展開 for the reader who needs the proof. The biome.json
 *      settings table keeps its own top-level Disclosure (Issue
 *      #1297, and the browser spec clicks it directly). No fact is
 *      dropped: every collapsed layer renders the same fact set the
 *      data module commits.
 *
 * Undetermined contract: an item whose version could not be resolved
 * renders the 「未確定」 badge instead of a guessed value — the same
 * fail-closed posture the data module documents.
 *
 * Icons are the committed public assets
 * (`public/github-profile/skills/*.svg`, tandpfun/skill-icons MIT)
 * referenced by URL — no `http/` module is imported. A technology
 * without a committed icon renders none; generic icon substitution
 * is deliberately avoided (Issue #1595).
 */

/* -------------------------------------------------------------------------- */
/* Page grid — the Home route's reading column                                */
/* -------------------------------------------------------------------------- */

/**
 * The page reads on the home route's exact column: one 800px measure
 * between two flexible gutters, every direct child on column 2.
 * (`src/routes/index.tsx` `HomeRoute` main.)
 */
const pageGrid = css({
	display: 'grid',
	gridTemplateColumns: '1fr minmax(0, min({sizes.measure}, 100% - var(--gutter) * 2)) 1fr',
	'--gutter': { base: '{spacing.4}', md: '{spacing.6}', lg: '{spacing.8}' },
	'& > *': { gridColumn: '2', minWidth: '0' },
	rowGap: { base: '6', md: '8' },
	paddingBlockEnd: { base: '6', md: '10' },
	color: 'text.default',
});

/** Section heading — stacked, full width, the home title voice. */
const sectionHeading = css({
	margin: '0',
	fontFamily: 'heading',
	fontWeight: '700',
	fontSize: 'lg',
	lineHeight: '1.4',
	letterSpacing: '-0.01em',
});

/** Small Japanese section note (the home muted note voice). */
const sectionNote = css(noteSansSm, {
	margin: '0',
});

/** Mono uppercase group label (the /about icon-plane voice). */
const groupLabel = css({
	fontFamily: 'mono',
	fontSize: 'xs',
	fontWeight: '600',
	letterSpacing: '0.06em',
	textTransform: 'uppercase',
	color: 'text.muted',
});

/** The small stat / count chip (hero row, section counts). */
const countChip = css({
	display: 'inline-flex',
	alignItems: 'center',
	paddingInline: '2',
	paddingBlock: '1',
	borderRadius: 'sm',
	backgroundColor: 'bg.subtle',
	fontFamily: 'mono',
	fontSize: 'xs',
	fontWeight: '600',
	color: 'text.muted',
	whiteSpace: 'nowrap',
});

/** Item name row: icon face + name + version, inline. */
const itemNameRow = css({
	display: 'flex',
	alignItems: 'center',
	flexWrap: 'wrap',
	gap: '2',
	minWidth: '0',
});

/** Evidence link (mono chip voice, carries the ↗ marker). */
const evidenceLink = css({
	fontFamily: 'mono',
	fontSize: 'xs',
	fontWeight: '600',
	display: 'inline-flex',
	alignItems: 'center',
	minHeight: '6',
});

/* -------------------------------------------------------------------------- */
/* Skill icon assets (public committed files, referenced by URL)              */
/* -------------------------------------------------------------------------- */

/** Base path of the committed skill icon assets. */
const ICON_ASSET_BASE = '/github-profile/skills';

/**
 * Icons that ship ONE variant only; every other id carries a
 * `-dark` / `-light` pair and the DARK chip is the face used on the
 * white panels (the same face `/about`'s skill row shows).
 */
const SINGLE_VARIANT_ICONS = new Set([
	'aftereffects',
	'c',
	'cpp',
	'csharp',
	'css',
	'dotnet',
	'git',
	'golang',
	'html',
	'illustrator',
	'javascript',
	'p5js',
	'photoshop',
	'premiere',
	'rust',
	'sass',
	'sqlite',
	'swift',
	'typescript',
	'xd',
]);

function iconSrc(id: string): string {
	return SINGLE_VARIANT_ICONS.has(id) ? `${id}.svg` : `${id}-dark.svg`;
}

function icon(id: string, title: string): { id: string; src: string; title: string } {
	return { id, src: `${ICON_ASSET_BASE}/${iconSrc(id)}`, title };
}

/**
 * The two committed skill lanes (the same grouping the GitHub
 * profile's Stack section renders). Ids mirror the committed asset
 * file names; `public/github-profile/skills/` is the SoT.
 */
const DESIGN_MEDIA_ICONS = [
	['figma', 'Figma'],
	['blender', 'Blender'],
	['photoshop', 'Photoshop'],
	['illustrator', 'Illustrator'],
	['aftereffects', 'After Effects'],
	['premiere', 'Premiere Pro'],
	['xd', 'Adobe XD'],
	['p5js', 'p5.js'],
	['unity', 'Unity'],
	['tailwind', 'Tailwind CSS'],
	['sass', 'Sass'],
] as const;

const CODE_PLATFORM_ICONS = [
	['typescript', 'TypeScript'],
	['javascript', 'JavaScript'],
	['python', 'Python'],
	['rust', 'Rust'],
	['golang', 'Go'],
	['csharp', 'C#'],
	['cpp', 'C++'],
	['c', 'C'],
	['swift', 'Swift'],
	['bash', 'Bash'],
	['powershell', 'PowerShell'],
	['react', 'React'],
	['nextjs', 'Next.js'],
	['nodejs', 'Node.js'],
	['bun', 'Bun'],
	['dotnet', '.NET'],
	['html', 'HTML'],
	['css', 'CSS'],
	['vite', 'Vite'],
	['vercel', 'Vercel'],
	['supabase', 'Supabase'],
	['pnpm', 'pnpm'],
	['npm', 'npm'],
	['gradle', 'Gradle'],
	['androidstudio', 'Android Studio'],
	['visualstudio', 'Visual Studio'],
	['vscode', 'VS Code'],
	['github', 'GitHub'],
	['git', 'Git'],
	['gcp', 'Google Cloud'],
	['cloudflare', 'Cloudflare'],
	['sqlite', 'SQLite'],
	['markdown', 'Markdown'],
	['notion', 'Notion'],
	['linux', 'Linux'],
	['ubuntu', 'Ubuntu'],
	['debian', 'Debian'],
] as const;

/**
 * Icon face per stack item that has a committed technology icon.
 * Deliberately sparse: an entry without a dedicated asset renders
 * none, and no technology's face appears twice — the platform face
 * (`cloudflare`) sits on the Workers entry only, the data-layer
 * entries keep their names unaccompanied.
 */
const ITEM_ICON_IDS: Readonly<Record<string, string>> = {
	'cloudflare-workers': 'cloudflare',
	react: 'react',
	typescript: 'typescript',
	vite: 'vite',
	pnpm: 'pnpm',
	'github-actions': 'github',
};

function itemIcon(itemId: string): { src: string; title: string } | undefined {
	const iconId = ITEM_ICON_IDS[itemId];
	if (iconId === undefined) return undefined;
	return { src: `${ICON_ASSET_BASE}/${iconSrc(iconId)}`, title: iconId };
}

/* -------------------------------------------------------------------------- */
/* Composition                                                                */
/* -------------------------------------------------------------------------- */

export function StackPage({ data }: { data: StackPageData }) {
	const sectionCount = data.sections.length;
	const itemCount = data.sections.reduce((sum, section) => sum + section.items.length, 0);
	return (
		<>
			<SkipLink />
			<main id="main" className={pageGrid}>
				<StackHero sectionCount={sectionCount} itemCount={itemCount} />
				<SectionAnchorNav sections={data.sections} />
				<RunFigure data={data} />
				<IconPlane />
				{data.sections.map((section) => (
					<StackSectionBlock key={section.id} section={section} />
				))}
				<ClosingBand />
			</main>
		</>
	);
}

/* -------------------------------------------------------------------------- */
/* 1. Hero — title, lede, stat row                                            */
/* -------------------------------------------------------------------------- */

function StackHero({ sectionCount, itemCount }: { sectionCount: number; itemCount: number }) {
	return (
		<header
			className={css({
				display: 'grid',
				gap: '3',
				paddingBlockStart: { base: '4', md: '6' },
			})}
		>
			<p className={cx(groupLabel, css({ margin: '0' }))}>my-web-2026 · /stack</p>
			<h1
				className={css({
					margin: '0',
					fontFamily: 'heading',
					fontSize: { base: '2xl', md: '3xl' },
					fontWeight: '700',
					lineHeight: '1.25',
					letterSpacing: '-0.01em',
				})}
			>
				開発スタック / Stack
			</h1>
			<p lang="ja" className={css(bodySansMd, { margin: '0', maxWidth: '46em' })}>
				このサイトを動かしている技術の一覧です。まず「このサイトの構成」で全体の関係を俯瞰し、各項目の採用理由と根拠は
				「採用理由と根拠」から展開して参照できます。version はリクエスト時に package.json と
				quality/profile.yaml から読み取るため、表示がソースから置き後れることはありません。
			</p>
			<Cluster gap="2" className={css({ flexWrap: 'wrap' })}>
				<span className={countChip}>{sectionCount} セクション</span>
				<span className={countChip}>{itemCount} 項目</span>
				<span className={countChip}>version はリクエスト時に解決</span>
			</Cluster>
		</header>
	);
}

/* -------------------------------------------------------------------------- */
/* 2. Section anchor nav — the 移動 layer                                     */
/* -------------------------------------------------------------------------- */

/**
 * Anchor chips over the catalog's eight groups. The overview layer
 * (figure + icon plane) answers "how does this fit together"; this
 * row is the jump surface for the reader who arrived looking for one
 * specific technology group, so the detail layer never has to be
 * scrolled blind.
 */
function SectionAnchorNav({ sections }: { sections: readonly StackSectionView[] }) {
	return (
		<nav
			aria-label="セクション移動"
			data-testid="stack-section-nav"
			className={css({ display: 'flex', flexWrap: 'wrap', gap: '2' })}
		>
			{sections.map((section) => (
				<TextLink key={section.id} href={`#stack-section-${section.id}`} variant="chip">
					<span lang="ja">{section.title}</span>
				</TextLink>
			))}
		</nav>
	);
}

/* -------------------------------------------------------------------------- */
/* 3. Run figure — the request path as a three-node diagram                   */
/* -------------------------------------------------------------------------- */

/**
 * The three runtime stages, named by the committed entries they
 * summarise. Node composition is fixed (the site's own architecture,
 * stated by the entries' 責務 fields); the version labels are read
 * from the resolved loader data, so the figure cannot drift from the
 * catalog below it.
 */
const RUN_FIGURE_NODES: ReadonlyArray<{
	label: string;
	/** The committed stack item ids the node names. */
	itemIds: readonly string[];
}> = [
	{ label: 'Edge runtime', itemIds: ['cloudflare-workers'] },
	{ label: 'App framework', itemIds: ['tanstack-start', 'hono'] },
	{ label: 'Data & assets', itemIds: ['cloudflare-d1', 'cloudflare-r2', 'static-assets'] },
];

function findItem(data: StackPageData, id: string): StackItemView | undefined {
	for (const section of data.sections) {
		const found = section.items.find((item) => item.id === id);
		if (found !== undefined) return found;
	}
	return undefined;
}

function RunFigure({ data }: { data: StackPageData }) {
	return (
		<section aria-labelledby="stack-figure-heading" className={css({ display: 'grid', gap: '3' })}>
			<div
				className={css({
					display: 'flex',
					alignItems: 'baseline',
					flexWrap: 'wrap',
					gap: '3',
				})}
			>
				<h2 id="stack-figure-heading" className={sectionHeading}>
					このサイトの構成
				</h2>
				<span className={groupLabel}>How the pieces fit</span>
			</div>
			<Panel variant="surface" radius="lg" padding="6">
				<div
					className={css({
						display: 'grid',
						gap: '3',
						alignItems: 'stretch',
						gridTemplateColumns: {
							base: 'minmax(0, 1fr)',
							md: 'minmax(0, 1fr) auto minmax(0, 1fr) auto minmax(0, 1fr)',
						},
					})}
				>
					{RUN_FIGURE_NODES.map((node, index) => (
						<Fragment key={node.label}>
							{index > 0 ? (
								<span
									aria-hidden="true"
									className={css({
										display: 'flex',
										alignItems: 'center',
										justifyContent: 'center',
										color: 'text.muted',
										transform: { base: 'rotate(90deg)', md: 'none' },
									})}
								>
									<MaterialSymbol d={ARROW_FORWARD_PATH} size={20} />
								</span>
							) : null}
							<Panel variant="subtle" radius="md" padding="4">
								<Stack gap="2">
									<span className={groupLabel}>{node.label}</span>
									{node.itemIds.map((id) => {
										const item = findItem(data, id);
										if (item === undefined) return null;
										return (
											<span
												key={id}
												className={css({
													display: 'flex',
													alignItems: 'baseline',
													flexWrap: 'wrap',
													gap: '2',
													justifyContent: 'space-between',
												})}
											>
												<strong
													className={css({
														fontFamily: 'sans',
														fontSize: 'sm',
														fontWeight: '700',
														color: 'text.default',
													})}
												>
													{item.name}
												</strong>
												<VersionBadge version={item.version} />
											</span>
										);
									})}
								</Stack>
							</Panel>
						</Fragment>
					))}
				</div>
				<p lang="ja" className={cx(sectionNote, css({ margin: '0', marginBlockStart: '4' }))}>
					リクエストは Workers の edge で受け、TanStack Start が描画し、Hono が /api/v1/*
					の外部境界を担い、D1 / R2 / Static Assets
					がデータとメディアを保持します。各技術の役割と採用要点は以下のカタログに項目別にあります。
				</p>
			</Panel>
		</section>
	);
}

/* -------------------------------------------------------------------------- */
/* 4. Icon plane — the committed skill inventory                              */
/* -------------------------------------------------------------------------- */

/**
 * The full committed inventory (48 skills / 2 lanes) — the deeper
 * surface behind /about: /about extracts the technologies currently
 * in use; this plane shows the whole recorded inventory. The
 * division is stated on the page so the two surfaces stop reading
 * as duplicates.
 */
function IconPlane() {
	const groups = [
		{ label: 'Design & media', icons: DESIGN_MEDIA_ICONS },
		{ label: 'Code & platform', icons: CODE_PLATFORM_ICONS },
	];
	const total = DESIGN_MEDIA_ICONS.length + CODE_PLATFORM_ICONS.length;
	return (
		<section aria-labelledby="stack-icons-heading" className={css({ display: 'grid', gap: '3' })}>
			<div className={css({ display: 'flex', alignItems: 'baseline', flexWrap: 'wrap', gap: '3' })}>
				<h2 id="stack-icons-heading" className={sectionHeading}>
					スキル全体像
				</h2>
				<span className={groupLabel}>Skills</span>
				<span className={countChip}>{total} technologies</span>
			</div>
			<Panel variant="surface" radius="lg" padding="6">
				<div className={css({ display: 'grid', gap: '5' })}>
					{groups.map((group) => (
						<div key={group.label} className={css({ display: 'grid', gap: '3' })}>
							<div className={css({ display: 'flex', alignItems: 'center', gap: '2' })}>
								<h3 className={groupLabel}>{group.label}</h3>
								<span className={countChip}>{group.icons.length}</span>
							</div>
							<ul
								aria-label={group.label}
								className={css({
									listStyle: 'none',
									margin: '0',
									padding: '0',
									display: 'flex',
									flexWrap: 'wrap',
									alignItems: 'center',
									gap: '2',
								})}
							>
								{group.icons.map(([id, title]) => (
									<li key={id} title={title}>
										<img
											src={icon(id, title).src}
											alt=""
											width={32}
											height={32}
											loading="lazy"
											decoding="async"
											className={css({
												display: 'block',
												width: '32px',
												height: '32px',
												borderRadius: 'sm',
											})}
										/>
										<span
											className={css({
												position: 'absolute',
												width: '1px',
												height: '1px',
												overflow: 'hidden',
												clipPath: 'inset(50%)',
											})}
										>
											{title}
										</span>
									</li>
								))}
							</ul>
						</div>
					))}
				</div>
				<p lang="ja" className={cx(sectionNote, css({ margin: '0', marginBlockStart: '5' }))}>
					GitHub プロフィールと共通のコミット済みスキル登録簿です。公開活動で
					<span className={css(emphasisDefault)}>現在使用している</span>
					技術だけを抽出した面は<TextLink href="/about">/about</TextLink>
					にあります。この面とカタログの重複は意図的ではありません —
					ここは登録簿全体、カタログはこのサイトが実際に載っている技術のみです。
				</p>
			</Panel>
		</section>
	);
}

/* -------------------------------------------------------------------------- */
/* 5. Stack catalog — the adopted stack on the continuous ground              */
/* -------------------------------------------------------------------------- */

/**
 * One section of the catalog. NO white panel: the catalog reads on
 * the page ground, separated by whitespace and a hairline between
 * items, so the page's white faces stay reserved for the two
 * overview figures (構成 figure / icon plane) instead of repeating
 * as same-rank boxes.
 */
function StackSectionBlock({ section }: { section: StackSectionView }) {
	return (
		<section
			id={`stack-section-${section.id}`}
			aria-labelledby={`stack-section-heading-${section.id}`}
			className={css({ display: 'grid', gap: { base: '2', md: '3' } })}
			data-testid={`stack-section-${section.id}`}
		>
			<div className={css({ display: 'flex', alignItems: 'baseline', flexWrap: 'wrap', gap: '3' })}>
				<h2 id={`stack-section-heading-${section.id}`} className={sectionHeading}>
					{section.title}
				</h2>
				<span className={groupLabel}>{section.titleEn}</span>
				<span className={cx(countChip, css({ marginInlineStart: 'auto' }))}>
					{section.items.length} 件
				</span>
			</div>
			{section.description !== undefined ? (
				<p lang="ja" className={cx(sectionNote, css({ margin: 0 }))}>
					{section.description}
				</p>
			) : null}
			<ul
				data-testid={`stack-items-${section.id}`}
				aria-label={section.title}
				className={cx(
					listResetClassName,
					css({
						margin: '0',
						marginBlockStart: { base: '2', md: '3' },
						display: 'grid',
						'& > li': {
							paddingBlockEnd: { base: '4', md: '4' },
						},
						'& > li + li': {
							borderTop: '1px solid',
							borderTopColor: 'border.subtle',
							paddingBlockStart: { base: '4', md: '4' },
						},
					}),
				)}
			>
				{section.items.map((item) => (
					<StackItemRow key={item.id} item={item} />
				))}
			</ul>
		</section>
	);
}

/**
 * One stack entry. The entry IS a native `<details>`: its summary is
 * the visible layer and carries the ROLE — icon face, name, resolved
 * version and the responsibility sentence — so a first pass reads
 * every role with zero clicks, and everything that answers
 * "why / says who" (採用理由, evidence links, committed code samples,
 * verification verdicts, the case-study hook) is one click away in
 * the body. No fact is dropped: the body renders the same fact set
 * the data module commits, and the browser spec reads it in the DOM.
 * The biome.json settings table keeps its own top-level Disclosure
 * outside the toggle (Issue #1297): it is runtime-resolved reference
 * data, not narrative.
 */
const itemDetails = css({
	minWidth: '0',
	'& > summary': {
		display: 'grid',
		position: 'relative',
		gridTemplateColumns: { base: 'minmax(0, 1fr)', md: 'minmax(0, 18rem) minmax(0, 1fr)' },
		alignItems: 'start',
		columnGap: { base: '0', md: '5' },
		rowGap: '1',
		paddingBlock: '3',
		paddingInlineEnd: { base: '6', md: '8' },
		cursor: 'pointer',
		listStyle: 'none',
		color: 'text.default',
		_hover: { color: 'text.muted' },
		_focusVisible: {
			outlineWidth: '2px',
			outlineStyle: 'solid',
			outlineColor: 'border.focus',
			outlineOffset: '2px',
			borderRadius: 'sm',
		},
		'&::-webkit-details-marker': { display: 'none' },
	},
	'&[open] > summary': {
		color: 'text.default',
		'& svg': { transform: 'rotate(90deg)' },
	},
	'& > div': {
		paddingBlock: '2',
		paddingBlockEnd: '4',
	},
});

function StackItemRow({ item }: { item: StackItemView }) {
	const icon = itemIcon(item.id);
	return (
		<li
			data-testid={`stack-item-${item.id}`}
			className={css({
				display: 'grid',
				gap: '2',
				alignContent: 'start',
				minWidth: '0',
			})}
		>
			<details className={itemDetails} data-testid={`stack-item-details-${item.id}`}>
				<summary>
					<span className={itemNameRow}>
						{icon !== undefined ? (
							<img
								src={icon.src}
								alt=""
								width={28}
								height={28}
								loading="lazy"
								decoding="async"
								className={css({
									display: 'block',
									width: '28px',
									height: '28px',
									borderRadius: 'sm',
									flexShrink: '0',
								})}
							/>
						) : null}
						<h3
							className={css({
								margin: '0',
								fontFamily: 'sans',
								fontSize: 'md',
								fontWeight: '700',
								color: 'inherit',
								minWidth: '0',
							})}
						>
							{item.name}
						</h3>
						<VersionBadge version={item.version} />
						<span
							aria-hidden="true"
							className={css({ display: 'inline-flex', color: 'text.muted' })}
						>
							<MaterialSymbol d={ARROW_FORWARD_PATH} size={16} />
						</span>
					</span>
					<p
						lang="ja"
						className={css({
							margin: '0',
							gridColumn: { base: '1', md: '2' },
							gridRow: { base: '2', md: '1' },
							fontFamily: 'sans',
							fontSize: 'sm',
							lineHeight: '1.7',
							color: 'inherit',
							maxWidth: '46em',
						})}
					>
						{item.responsibility}
					</p>
				</summary>
				<div>
					<Stack gap="4" className={css({ minWidth: '0' })}>
						<p className={css(noteSansXsBody, { margin: '0' })}>
							<span className={css(emphasisDefault)}>採用理由 — </span>
							{item.reason}
						</p>
						{item.samples !== undefined && item.samples.length > 0 ? (
							<Stack
								data-testid={`stack-samples-${item.id}`}
								gap="4"
								className={css({ minWidth: '0' })}
							>
								{item.samples.map((sample) => (
									<Stack key={sample.label} gap="2" className={css({ minWidth: '0' })}>
										<CodeBlock label={sample.label} code={sample.code} language={sample.language} />
										{sample.note !== undefined ? (
											<p className={css(noteSansXsBody, { margin: '0' })}>{sample.note}</p>
										) : null}
									</Stack>
								))}
							</Stack>
						) : null}
						{item.checks !== undefined && item.checks.length > 0 ? (
							<StackChecks checks={item.checks} itemId={item.id} />
						) : null}
						{item.caseStudy !== undefined ? (
							// Issue #1297 — a stack item that a published project
							// documents links INTO that case study, so the
							// reference list connects to the narrative surface.
							<p className={css({ margin: '0' })}>
								<TextLink href={item.caseStudy.href}>
									<span>{item.caseStudy.label}</span>
									<span aria-hidden="true"> →</span>
								</TextLink>
							</p>
						) : null}
						{item.evidence.length > 0 ? (
							<Cluster as="ul" aria-label="根拠 source" gap="3" className={listResetClassName}>
								{item.evidence.map((link) => (
									<li key={link.href}>
										<TextLink
											href={link.href}
											target="_blank"
											rel="noopener noreferrer"
											className={evidenceLink}
										>
											<span>{link.label}</span>
											<span aria-hidden="true">↗</span>
										</TextLink>
									</li>
								))}
							</Cluster>
						) : null}
					</Stack>
				</div>
			</details>
			{item.settings !== undefined && item.settings.length > 0 ? (
				// Issue #1297 — the biome.json dump is reference data,
				// not narrative: it collapses behind its own Disclosure
				// OUTSIDE the item toggle, so the collapsed catalog
				// rhythm keeps a single summary line for it.
				<div data-testid={`stack-settings-${item.id}`}>
					<Disclosure summary="biome.json の設定値（リクエスト時にファイルから読み取り）">
						<DataTable
							caption="biome.json の設定値"
							columns={BIOME_SETTINGS_COLUMNS}
							rows={biomeSettingsRows(item.settings)}
							compact
						/>
					</Disclosure>
				</div>
			) : null}
		</li>
	);
}

/* -------------------------------------------------------------------------- */
/* 6. Closing band                                                            */
/* -------------------------------------------------------------------------- */

function ClosingBand() {
	return (
		// Issue #1297 — the reference list ends with a next step
		// (contact / the repository itself) instead of dead-ending at
		// the last item. On the ground with a hairline, like the
		// catalog above — no extra white face at the page's end.
		<footer
			className={css({
				borderTop: '1px solid',
				borderTopColor: 'border.subtle',
				paddingBlockStart: { base: '4', md: '6' },
			})}
		>
			<Stack gap="3">
				<div
					className={css({ display: 'flex', alignItems: 'baseline', flexWrap: 'wrap', gap: '3' })}
				>
					<h2 className={sectionHeading}>スタックの判断について話す</h2>
					<span className={groupLabel}>Keep in touch</span>
				</div>
				<p lang="ja" className={cx(sectionNote, css({ margin: '0' }))}>
					この一覧は公開リポジトリの設定ファイルと検証記録から生成しています。技術選定の背景・記事執筆の相談・掲載の訂正は
					contact の verified channel から、実装の一次情報は GitHub repository からどうぞ。
				</p>
				<Cluster gap="3">
					<Button as="a" href="/contact" variant="primary">
						<span lang="ja">Contact を見る</span>
						<MaterialSymbol d={ARROW_FORWARD_PATH} size={18} />
					</Button>
					{/* Issue #1323 — `Button variant="secondary"` is not
					    safe on an inverse tone; the reference link takes
					    the chip affordance instead. */}
					<TextLink
						href="https://github.com/rebuildup/my-web-2026"
						target="_blank"
						rel="noopener noreferrer"
						variant="chip"
					>
						<span>GitHub repository</span>
						<MaterialSymbol d={ARROW_FORWARD_PATH} size={18} />
					</TextLink>
				</Cluster>
			</Stack>
		</footer>
	);
}

/* -------------------------------------------------------------------------- */
/* Shared pieces                                                              */
/* -------------------------------------------------------------------------- */

/**
 * Verification verdicts for the component-integration example
 * (Issue #510). Each check renders its status as a literal token —
 * `pass` / `fail` / `not run` / `not applicable` — so the four states
 * stay distinguishable without relying on colour (the editorial
 * semantic layer carries no status hue, Issue #887). `pass` uses the
 * accent badge tone; every other state stays neutral, because a
 * `not-applicable` verdict is a boundary statement, not a warning.
 */
const CHECK_STATUS_LABEL: Readonly<Record<StackCheckStatus, string>> = {
	pass: 'pass',
	fail: 'fail',
	'not-run': 'not run',
	'not-applicable': 'not applicable',
};

function StackChecks({
	checks,
	itemId,
}: {
	checks: NonNullable<StackItemView['checks']>;
	itemId: string;
}) {
	return (
		<Stack
			as="ul"
			gap="2"
			aria-label="検証状況"
			data-testid={`stack-checks-${itemId}`}
			className={listResetClassName}
		>
			{checks.map((check) => (
				<li
					key={check.id}
					data-testid={`stack-check-${check.id}`}
					data-status={check.status}
					className={css(vStackGap1)}
				>
					<span
						className={css({
							display: 'inline-flex',
							alignItems: 'center',
							gap: '2',
							flexWrap: 'wrap',
						})}
					>
						<Badge tone={check.status === 'pass' ? 'accent' : 'neutral'}>
							<span className={css({ fontFamily: 'mono' })}>
								{CHECK_STATUS_LABEL[check.status]}
							</span>
						</Badge>
						<span
							className={css({
								fontFamily: 'sans',
								fontSize: 'sm',
								fontWeight: '600',
								color: 'text.default',
							})}
						>
							{check.label}
						</span>
					</span>
					{check.note !== undefined ? (
						<span
							className={css({
								fontFamily: 'sans',
								fontSize: 'xs',
								lineHeight: '1.7',
								color: 'text.muted',
							})}
						>
							{check.note}
						</span>
					) : null}
				</li>
			))}
		</Stack>
	);
}

/**
 * Version badge. `resolved` shows the label the loader read from the
 * live source; `undetermined` shows 「未確定」 — never a guess;
 * `none` renders nothing (the item has no meaningful version).
 */
function VersionBadge({ version }: { version: StackItemView['version'] }) {
	if (version.state === 'none') return null;
	if (version.state === 'undetermined') {
		return (
			<Badge tone="neutral">
				<span lang="ja">未確定</span>
			</Badge>
		);
	}
	return (
		<Badge tone="accent">
			<span className={css({ fontFamily: 'mono' })}>{version.label}</span>
		</Badge>
	);
}

function biomeSettingsRows(settings: readonly StackFactRow[]): TableRow[] {
	return settings.map((row) => ({
		key: row.label,
		label: row.label,
		cells: { value: row.value },
	}));
}
