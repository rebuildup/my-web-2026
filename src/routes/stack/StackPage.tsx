import { css, cx } from '../../../styled-system/css';
import { SectionSpy } from '../../editorial/nav';
import { Badge } from '../../editorial/primitives/Badge';
import { Button } from '../../editorial/primitives/Button';
import { Container } from '../../editorial/primitives/Container';
import { Disclosure } from '../../editorial/primitives/Disclosure';
import { Cluster, Stack, listResetClassName } from '../../editorial/primitives/Flow';
import { Grid, GridItem } from '../../editorial/primitives/Grid';
import { MaterialSymbol } from '../../editorial/primitives/MaterialSymbol';
import { SkipLink } from '../../editorial/primitives/SkipLink';
import { TextLink } from '../../editorial/primitives/TextLink';
import { ARROW_FORWARD_PATH } from '../../editorial/primitives/material-symbol-paths';
import {
	bodySansSmLoose,
	eyebrowMonoXs,
	ledeSansLg,
	noteMonoSm,
	noteSansXsBody,
	pageTitleFlush,
	vStackGap1,
} from '../../editorial/primitives/shared-styles';
import { CodeBlock, DataTable, type TableRow } from '../../editorial/table-code';
import { VenueRoom } from '../../editorial/venue/floor-plan';
import { BIOME_SETTINGS_COLUMNS } from './biome-settings-table';
import type { StackItemView, StackPageData, StackSectionView } from './resolve';
import type { StackCheckStatus, StackFactRow } from './stack';

/**
 * `/stack` page composition (Issue #381).
 *
 * Presentation only — the article data lives in `stack.ts` and the
 * resolved versions arrive through the route loader (`load.ts`), so
 * this component renders exactly what the server resolved and never
 * re-derives a fact.
 *
 * Layout mirrors `/links`: skip link → hero → one section per
 * `STACK_SECTIONS` entry → item rows. Sections are mapped from the
 * data array, so a later Issue appending a section needs no change
 * here.
 *
 * Undetermined contract: an item whose version could not be resolved
 * renders the 「未確定」 badge instead of a guessed value — the same
 * fail-closed posture the data module documents.
 */
const plaque = css({
	fontFamily: 'mono',
	fontSize: 'xs',
	letterSpacing: '0.2em',
	textTransform: 'uppercase',
	color: 'text.muted',
});

const vitrine = css({
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.subtle',
	background: 'bg.surface',
});

const roomHead = css({
	display: 'grid',
	gridTemplateColumns: { base: 'minmax(0, 1fr)', lg: 'minmax(0, 3fr) minmax(0, 9fr)' },
	gap: { base: '6', lg: '10' },
	marginBlockStart: '6',
});

/**
 * StackAtlas — the `/stack` first-view protagonist (Issue #1340,
 * epic #1266 wave 3, `docs/visual/hero-protagonist-vocabulary.md`
 * §3.4 `data-led`).
 *
 * The page's subject is the ENGINEERING WHOLE — every adopted
 * technology, its section, its count — so the entry shows the whole
 * map before any prose: one row per section, the section's own title
 * as the link into its detail block, and every item name set as a
 * dense mono index. It is the wave-2 `StackIndex` promoted from a
 * 4-track aside to the hero's main column, with the items themselves
 * (not just counts) now visible.
 *
 * Data-honest by construction: rows and tags are derived from
 * `data.sections` — nothing is hand-listed, so a section appended
 * later appears here without a second edit.
 */
/**
 * StackFlow — the request path as a gallery route (Issue #1266
 * round 12): the spec asks for relationships/usages, not a name
 * list, so the vitrine opens with how a request actually crosses
 * the venue — request → edge → SSR → API → data → response, each
 * stop a room on the path. The atlas below remains the directory.
 */
const FLOW_STATIONS = [
	{
		code: 'REQ',
		name: 'Request',
		role: 'browser navigation',
		cargo: [] as readonly string[],
	},
	{
		code: 'EDGE',
		name: 'Workers',
		role: 'edge runtime',
		cargo: ['cloudflare-workers'],
	},
	{
		code: 'APP',
		name: 'Start · React',
		role: 'SSR + Hono API',
		cargo: ['tanstack-start', 'hono'],
	},
	{
		code: 'DATA',
		name: 'D1 · R2',
		role: 'query + objects',
		cargo: ['cloudflare-d1', 'cloudflare-r2', 'static-assets'],
	},
	{
		code: 'OUT',
		name: 'Response',
		role: 'HTML · JSON · media',
		cargo: [] as readonly string[],
	},
] as const;

function StackFlow({ sections }: { readonly sections: readonly StackSectionView[] }) {
	const itemNames = new Map(
		sections.flatMap((section) => section.items.map((item) => [item.id, item.name] as const)),
	);
	return (
		<figure
			className={css({
				margin: '0 0 6',
				padding: '4',
				borderWidth: '1px',
				borderStyle: 'solid',
				borderColor: 'border.subtle',
				background: 'bg.canvas',
			})}
		>
			<figcaption className={cx(plaque, css({ margin: '0 0 3' }))}>
				REQ PATH — request lifecycle
			</figcaption>
			<ol
				className={css({
					margin: '0',
					padding: '0',
					listStyle: 'none',
					display: 'flex',
					flexWrap: 'wrap',
					alignItems: 'stretch',
					gap: '2',
				})}
			>
				{FLOW_STATIONS.map((station, index) => {
					const cargo = station.cargo
						.map((id) => itemNames.get(id))
						.filter((name): name is string => name !== undefined);
					return (
						<li key={station.code} className={css({ display: 'contents' })}>
							{index > 0 ? (
								<span
									aria-hidden="true"
									className={css({
										alignSelf: 'center',
										fontFamily: 'mono',
										fontSize: 'sm',
										fontWeight: '700',
										color: 'text.default',
										paddingInline: '1',
									})}
								>
									→
								</span>
							) : null}
							<span
								className={css({
									flex: '1 1 7rem',
									minWidth: '0',
									padding: '3',
									borderWidth: '1px',
									borderStyle: 'solid',
									borderColor: 'border.subtle',
									borderRadius: '999px',
									background: 'bg.surface',
								})}
							>
								<span
									className={css({
										display: 'block',
										fontFamily: 'mono',
										fontSize: '2xs',
										letterSpacing: '0.14em',
										color: 'text.muted',
									})}
								>
									{station.code}
								</span>
								<span
									className={css({
										display: 'block',
										marginBlockStart: '1',
										fontFamily: 'heading',
										fontSize: 'sm',
										fontWeight: '700',
										color: 'text.default',
									})}
								>
									{station.name}
								</span>
								<span
									className={css({
										display: 'block',
										marginBlockStart: '1',
										fontFamily: 'mono',
										fontSize: '2xs',
										color: 'text.muted',
									})}
								>
									{station.role}
								</span>
								{cargo.length > 0 ? (
									<span
										className={css({
											display: 'block',
											marginBlockStart: '2',
											fontFamily: 'mono',
											fontSize: '2xs',
											color: 'text.default',
										})}
									>
										{cargo.join(' · ')}
									</span>
								) : null}
							</span>
						</li>
					);
				})}
			</ol>
		</figure>
	);
}

function StackAtlas({ sections }: { readonly sections: readonly StackSectionView[] }) {
	return (
		<ol
			data-testid="stack-atlas"
			className={css({
				margin: '0',
				padding: '0',
				listStyle: 'none',
				borderBlockStartWidth: '1px',
				borderBlockStartStyle: 'solid',
				borderBlockStartColor: 'border.subtle',
			})}
		>
			{sections.map((section, index) => (
				<li
					key={section.id}
					data-testid={`stack-atlas-${section.id}`}
					className={css({
						paddingBlock: '5',
						borderBlockEndWidth: '1px',
						borderBlockEndStyle: 'solid',
						borderBlockEndColor: 'border.subtle',
					})}
				>
					<Cluster gap="3" align="baseline">
						<span
							className={css({
								...noteMonoSm,
								borderWidth: '1px',
								borderStyle: 'solid',
								borderColor: 'border.strong',
								borderRadius: 'lg',
								paddingInline: '3',
								paddingBlock: '1',
								letterSpacing: '0.12em',
							})}
						>
							ROOM {String(index + 1).padStart(2, '0')}
						</span>
						<TextLink href={`#stack-section-${section.id}`} className={css({ fontWeight: '600' })}>
							<span>{section.title}</span>
						</TextLink>
						<span
							className={css({
								fontFamily: 'mono',
								fontSize: 'xs',
								letterSpacing: '0.04em',
								color: 'text.muted',
							})}
						>
							{section.titleEn}
						</span>
						<span
							className={css({
								marginInlineStart: 'auto',
								fontFamily: 'mono',
								fontSize: 'xs',
								fontVariantNumeric: 'tabular-nums',
								color: 'text.muted',
							})}
						>
							{section.items.length} EXHIBITS
						</span>
					</Cluster>
					<p
						className={css({
							margin: '0',
							marginBlockStart: '3',
							marginInlineStart: '0',
							fontFamily: 'sans',
							fontSize: 'sm',
							lineHeight: '2',
							color: 'text.muted',
						})}
					>
						{section.items.map((item, itemIndex) => (
							<span key={item.id}>
								{itemIndex > 0 ? <span aria-hidden="true"> — </span> : null}
								{item.name}
							</span>
						))}
					</p>
				</li>
			))}
		</ol>
	);
}

function orderSections(sections: StackPageData['sections']): StackPageData['sections'] {
	const rank = (id: string) => {
		const index = SECTION_ORDER.indexOf(id as (typeof SECTION_ORDER)[number]);
		return index === -1 ? SECTION_ORDER.length : index;
	};
	return [...sections].sort((a, b) => rank(a.id) - rank(b.id));
}

/**
 * Issue #1266 round 3 — the venue sequences its wings by visitor path:
 * the exhibition pieces first (the integrated works and the surface
 * they hang on), then the building services that keep them running,
 * the archive stacks, the conservation lab, and the study room last.
 */
const SECTION_ORDER = [
	'component-integration',
	'styling',
	'runtime',
	'delivery',
	'data',
	'quality',
	'biome',
	'exploration',
] as const;

export function StackPage({ data }: { data: StackPageData }) {
	const sections = orderSections(data.sections);
	return (
		<>
			<SkipLink />
			{/* Issue #1320 — the sticky section index: once the hero has
			    scrolled away, a quiet mono strip pinned to the top names
			    the current section and links every one. Same mechanism
			    as `/about` (Issue #1296), shared through
			    `editorial/nav/SectionSpy`. */}
			<SectionSpy
				items={sections}
				idKey="id"
				labelKey="titleEn"
				idPrefix="stack-section-"
				ariaLabel="Section index"
			/>
			{/* Issue #1340 — the entry is the stack's own MAP, not the
			    shared PageHero text block: a narrow title rail beside
			    `StackAtlas`, the whole section/item inventory rendered
			    data-led. The wave-2 right-column `StackIndex` is gone —
			    the atlas IS the index, promoted to the protagonist. */}
			{/* W.00 — the workshop lobby: the wall text beside the
			    tool wall (the atlas) hung as the floor's directory. */}
			<header className={css({ position: 'relative', paddingBlock: { base: '16', lg: '24' } })}>
				<Container>
					<p className={cx(plaque, css({ margin: '0' }))}>rebuildup.dev · /stack · TOOL LIBRARY</p>
					{/* W.00 — the piece hangs first: the tool wall fills the
					    vitrine at full measure; the wall text (title, lede,
					    counts) files beneath as the room label copy. */}
					<div className={cx(vitrine, css({ padding: '6', marginBlockStart: '6' }))}>
						<p className={cx(plaque, css({ margin: '0 0 4' }))}>
							TOOL WALL — {sections.length} BENCHES
						</p>
						<StackFlow sections={sections} />
						<StackAtlas sections={sections} />
					</div>
					<Grid
						template="12"
						gap="6"
						columnGap={{ base: '4', lg: '6' }}
						className={css({ marginBlockStart: '8' })}
					>
						<GridItem span={{ base: 12, lg: 8 }} className={css({ minWidth: '0' })}>
							<p
								className={css({
									...noteMonoSm,
									margin: '0',
									letterSpacing: '0.04em',
								})}
							>
								my-web-2026 · /stack
							</p>
							<h1 id="stack-hero-title" className={css(pageTitleFlush, { marginBlockStart: '4' })}>
								開発スタック / Stack
							</h1>
							<p className={css(ledeSansLg, { marginBlockStart: '6', textWrap: 'pretty' })}>
								このサイトの技術選定を、採用理由と根拠ファイルへのリンク付きで記録した一覧です。version
								は package.json と profile.yaml
								から読み取り、判断の背景は各項目の「採用理由」が語ります。検討して見送った案は末尾の
								Exploration 節に分けています。
							</p>
						</GridItem>
						<GridItem
							span={{ base: 12, lg: 4 }}
							className={css({ minWidth: '0', alignSelf: 'end' })}
						>
							<p
								className={css({
									margin: '0',
									fontFamily: 'mono',
									fontSize: 'sm',
									fontVariantNumeric: 'tabular-nums',
									color: 'text.muted',
								})}
								data-testid="stack-hero-counts"
							>
								{sections.length} sections ·{' '}
								{sections.reduce((count, section) => count + section.items.length, 0)} items
							</p>
						</GridItem>
					</Grid>
				</Container>
			</header>
			<main id="main">
				{sections.map((section, index) => (
					<StackSectionBlock key={section.id} section={section} index={index + 1} />
				))}
				{/* Exit — the workshop's way out toward contact. */}
				<VenueRoom code="EXIT" label="Exit" no="/ NEXT">
					<section
						className={css({
							paddingBlock: { base: '16', lg: '24' },
							background: 'bg.inverse',
							color: 'text.inverse',
						})}
						aria-labelledby="stack-closing-heading"
					>
						<Container>
							<p className={cx(plaque, css({ margin: '0', color: 'text.inverse' }))}>
								EXIT — TOOL LIBRARY
							</p>
							<div
								className={css({
									display: 'grid',
									gridTemplateColumns: {
										base: 'minmax(0, 1fr)',
										lg: 'minmax(0, 7fr) minmax(0, 5fr)',
									},
									gap: { base: '8', lg: '12' },
									alignItems: 'end',
									marginBlockStart: '6',
								})}
							>
								<div>
									<h2
										id="stack-closing-heading"
										className={css({
											margin: '0',
											fontFamily: 'heading',
											fontSize: { base: '2xl', lg: '4xl' },
											fontWeight: '700',
											letterSpacing: '-0.02em',
											lineHeight: '1.1',
											color: 'text.inverse',
										})}
									>
										スタックの判断について話す
										<span
											className={css({
												display: 'block',
												fontFamily: 'heading',
												fontSize: { base: 'xl', lg: '2xl' },
												fontWeight: '700',
												color: 'text.inverse',
												opacity: 0.7,
												marginBlockStart: '2',
											})}
										>
											Keep in touch
										</span>
									</h2>
									<p
										className={css({
											margin: '6 0 0',
											maxWidth: '38rem',
											fontFamily: 'sans',
											fontSize: 'md',
											lineHeight: '1.6',
											color: 'text.inverse',
											opacity: 0.85,
										})}
									>
										この一覧は公開リポジトリの設定ファイルと検証記録から生成しています。技術選定の背景・記事執筆の相談・掲載の訂正は
										contact の verified channel から、実装の一次情報は GitHub repository
										からどうぞ。
									</p>
									<Cluster gap="3" className={css({ marginBlockStart: '8' })}>
										<Button as="a" href="/contact" variant="primary">
											<span lang="ja">Contact を見る</span>
											<MaterialSymbol d={ARROW_FORWARD_PATH} size={18} />
										</Button>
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
								</div>
							</div>
						</Container>
					</section>
				</VenueRoom>
			</main>
		</>
	);
}

function StackSectionBlock({
	section,
	index,
}: {
	section: StackSectionView;
	index: number;
}) {
	return (
		/* W.nn — one workbench per stack section; the bench carries
		   the tools laid out for inspection. */
		<VenueRoom
			code={`W.${String(index).padStart(2, '0')}`}
			label={section.titleEn}
			no={`/ ${section.items.length} TOOLS`}
		>
			<section
				className={css({
					paddingBlock: { base: '14', lg: '20' },
					borderTopWidth: '1px',
					borderTopStyle: 'solid',
					borderTopColor: 'border.subtle',
					background: index % 2 === 0 ? 'bg.subtle' : 'bg.canvas',
				})}
				data-testid={`stack-section-${section.id}`}
				aria-labelledby={`stack-section-${section.id}`}
			>
				<Container>
					<div className={roomHead}>
						<div>
							<p className={cx(plaque, css({ margin: '0' }))}>
								BENCH {String(index).padStart(2, '0')}
							</p>
							<h2
								id={`stack-section-${section.id}`}
								className={css({
									margin: '0',
									marginBlockStart: '3',
									fontFamily: 'heading',
									fontSize: { base: '2xl', lg: '3xl' },
									fontWeight: '700',
									letterSpacing: '-0.02em',
									lineHeight: '1.15',
									color: 'text.default',
								})}
							>
								{section.title}
								<span
									className={css({
										display: 'block',
										fontFamily: 'mono',
										fontSize: 'sm',
										fontWeight: '400',
										letterSpacing: '0.06em',
										color: 'text.muted',
										marginBlockStart: '2',
									})}
								>
									{section.titleEn}
								</span>
							</h2>
							<p
								className={css({
									margin: '4 0 0',
									fontFamily: 'sans',
									fontSize: 'sm',
									lineHeight: '1.6',
									color: 'text.muted',
									textWrap: 'pretty',
								})}
							>
								{section.description}
							</p>
						</div>
						<Stack
							as="ul"
							gap="6"
							data-testid={`stack-items-${section.id}`}
							className={cx(
								listResetClassName,
								css({
									borderTopWidth: '2px',
									borderTopStyle: 'solid',
									borderTopColor: 'border.strong',
									paddingBlockStart: '8',
								}),
							)}
						>
							{section.items.map((item) => (
								<StackItemRow key={item.id} item={item} />
							))}
						</Stack>
					</div>
				</Container>
			</section>
		</VenueRoom>
	);
}

function StackItemRow({ item }: { item: StackItemView }) {
	return (
		/* Proposal C — each tool sits in its own display case on the
		   bench: a framed panel with the piece name at display scale
		   and its spec (version) lettered beside it. */
		<li data-testid={`stack-item-${item.id}`} className={css({ listStyle: 'none' })}>
			<article
				className={css({
					display: 'flex',
					flexDirection: 'column',
					gap: '4',
					padding: '8',
					borderWidth: '1px',
					borderStyle: 'solid',
					borderColor: 'border.strong',
					background: 'bg.surface',
				})}
			>
				<header
					className={css({
						display: 'flex',
						flexWrap: 'wrap',
						alignItems: 'baseline',
						gap: '4',
						paddingBlockEnd: '4',
						borderBlockEndWidth: '1px',
						borderBlockEndStyle: 'solid',
						borderBlockEndColor: 'border.subtle',
					})}
				>
					<h3
						className={css({
							margin: '0',
							fontFamily: 'heading',
							fontSize: '2xl',
							fontWeight: '700',
							letterSpacing: '-0.02em',
							color: 'text.default',
						})}
					>
						{item.name}
					</h3>
					<VersionBadge version={item.version} />
				</header>
				<div className={css(vStackGap1)} data-testid={`stack-reason-${item.id}`}>
					<span className={css(eyebrowMonoXs)}>Didactic · 採用理由</span>
					<p className={css(bodySansSmLoose)}>{item.reason}</p>
				</div>
				<p
					className={css({
						margin: '0',
						fontFamily: 'sans',
						fontSize: 'md',
						lineHeight: '1.7',
						color: 'text.default',
					})}
				>
					{item.responsibility}
				</p>
				<Stack gap="3" className={css({ minWidth: '0' })}>
					{item.settings !== undefined && item.settings.length > 0 ? (
						// Issue #1297 — the biome.json dump is reference data,
						// not narrative: it collapses behind a Disclosure so
						// the decision (採用理由 / before-after) reads first.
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
										<p className={css(noteSansXsBody)}>{sample.note}</p>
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
						<Cluster as="ul" aria-label="根拠 source" className={listResetClassName}>
							{item.evidence.map((link) => (
								<li key={link.href}>
									<TextLink
										href={link.href}
										target="_blank"
										rel="noopener noreferrer"
										className={css({
											fontFamily: 'mono',
											fontSize: 'xs',
											fontWeight: '600',
											display: 'inline-flex',
											alignItems: 'center',
											minHeight: '6',
										})}
									>
										<span>{link.label}</span>
										<span aria-hidden="true">↗</span>
									</TextLink>
								</li>
							))}
						</Cluster>
					) : null}
				</Stack>
			</article>
		</li>
	);
}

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
