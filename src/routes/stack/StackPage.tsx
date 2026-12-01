import { css, cx } from '../../../styled-system/css';
import { SectionSpy } from '../../editorial/nav';
import { Badge } from '../../editorial/primitives/Badge';
import { Button } from '../../editorial/primitives/Button';
import { Container } from '../../editorial/primitives/Container';
import { Disclosure } from '../../editorial/primitives/Disclosure';
import { Cluster, Stack, listResetClassName } from '../../editorial/primitives/Flow';
import { Split } from '../../editorial/primitives/Grid';
import { MaterialSymbol } from '../../editorial/primitives/MaterialSymbol';
import { SkipLink } from '../../editorial/primitives/SkipLink';
import { TextLink } from '../../editorial/primitives/TextLink';
import { ARROW_FORWARD_PATH } from '../../editorial/primitives/material-symbol-paths';
import {
	bodySansSmLoose,
	eyebrowMonoXs,
	eyebrowMonoXsLoose,
	ledeSansLg,
	noteMonoSm,
	noteSansXsBody,
	pageTitleFlush,
	vStackGap1,
} from '../../editorial/primitives/shared-styles';
import { CodeBlock, DataTable, type TableRow } from '../../editorial/table-code';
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
const sheet = css({
	position: 'relative',
	display: 'grid',
	gridTemplateColumns: { base: '1fr', lg: '88px minmax(0, 1fr)' },
	borderTopWidth: '1px',
	borderTopStyle: 'solid',
	borderTopColor: 'border.strong',
});

const rail = css({
	position: 'relative',
	display: { base: 'none', lg: 'block' },
	borderInlineEndWidth: '1px',
	borderInlineEndStyle: 'solid',
	borderInlineEndColor: 'border.strong',
	backgroundImage:
		'repeating-linear-gradient(to bottom, var(--colors-border-subtle) 0 1px, transparent 1px 24px)',
});

const stationFlag = css({
	...noteMonoSm,
	writingMode: 'vertical-rl',
	position: 'absolute',
	top: '8',
	insetInlineStart: '4',
	letterSpacing: '0.2em',
	color: 'text.muted',
});

const sheetTag = css({
	...noteMonoSm,
	position: { base: 'static', lg: 'absolute' },
	top: '5',
	insetInlineEnd: '5',
	letterSpacing: '0.18em',
});

const panel = css({
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.strong',
	background: 'bg.surface',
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
 * StackFlow — the request path as a surveyed transect (Issue #1266
 * round 12): the spec asks for relationships/usages, not a name
 * list, so the index opens with how a request actually crosses the
 * stack — browser → edge → SSR → API → data → response. Stations
 * are square stakes on a dashed line; the atlas below remains the
 * inventory.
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
				borderStyle: 'dashed',
				borderColor: 'border.subtle',
				background: 'bg.canvas',
			})}
		>
			<figcaption className={css({ ...noteMonoSm, margin: '0 0 3', letterSpacing: '0.14em' })}>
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
									borderBlockStartWidth: '3px',
									borderBlockStartColor: 'border.strong',
									borderRadius: '1px',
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
				borderBlockStartColor: 'border.strong',
			})}
		>
			{sections.map((section, index) => (
				<li
					key={section.id}
					data-testid={`stack-atlas-${section.id}`}
					className={css({
						display: 'grid',
						gridTemplateColumns: { base: '1fr', lg: '7ch 1fr' },
						gap: { base: '2', lg: '6' },
						paddingBlock: '4',
						paddingInlineStart: '4',
						borderInlineStartWidth: '3px',
						borderInlineStartStyle: 'solid',
						borderInlineStartColor: 'border.strong',
						borderBlockEndWidth: '1px',
						borderBlockEndStyle: 'solid',
						borderBlockEndColor: 'border.subtle',
					})}
				>
					<span
						aria-hidden="true"
						className={css({
							...noteMonoSm,
							fontVariantNumeric: 'tabular-nums',
							letterSpacing: '0.1em',
							color: 'text.muted',
							paddingBlockStart: '1',
						})}
					>
						STA.{String(index + 1).padStart(2, '0')}
					</span>
					<div className={css({ minWidth: '0' })}>
						<Cluster gap="3" align="baseline">
							<TextLink
								href={`#stack-section-${section.id}`}
								className={css({ fontWeight: '700' })}
							>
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
								{section.items.length} LOGGED
							</span>
						</Cluster>
						<ul
							className={cx(
								listResetClassName,
								css({
									display: 'grid',
									gridTemplateColumns: { base: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(3, 1fr)' },
									gap: '1 6',
									marginBlockStart: '3',
								}),
							)}
						>
							{section.items.map((item) => (
								<li
									key={item.id}
									className={css({
										fontFamily: 'mono',
										fontSize: 'xs',
										lineHeight: '1.9',
										color: 'text.muted',
									})}
								>
									{item.name}
								</li>
							))}
						</ul>
					</div>
				</li>
			))}
		</ol>
	);
}

/**
 * Issue #1266 round 3 — the transect reads edge-inward: how the site is
 * delivered, what runs, what it stores, how it is styled, how it is
 * verified, then the meta sections. The committed inventory order is a
 * document order; the field log imposes its own survey sequence.
 */
const SECTION_ORDER = [
	'delivery',
	'runtime',
	'data',
	'styling',
	'quality',
	'biome',
	'component-integration',
	'exploration',
] as const;

function orderSections(sections: StackPageData['sections']): StackPageData['sections'] {
	const rank = (id: string) => {
		const index = SECTION_ORDER.indexOf(id as (typeof SECTION_ORDER)[number]);
		return index === -1 ? SECTION_ORDER.length : index;
	};
	return [...sections].sort((a, b) => rank(a.id) - rank(b.id));
}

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
			{/* SHT.00 — the header sheet: survey rail + instrument
			    readout + the page title + the atlas as the sheet's
			    specimen index. Proposal B, Issue #1266 round 3. */}
			<header className={sheet}>
				<div className={rail} aria-hidden="true">
					<span className={stationFlag}>SPECIMEN LEDGER</span>
				</div>
				<div>
					<Container>
						<span className={sheetTag}>SHT.00 / HEADER</span>
						<div className={css({ paddingBlock: { base: '14', lg: '22' } })}>
							{/* Ledger-first: the index IS the record — a
							    compact sheet head, then the atlas across the
							    full measure, and the scope note filed after
							    the data like a margin annotation. */}
							<div
								className={css({
									display: 'flex',
									flexWrap: 'wrap',
									justifyContent: 'space-between',
									alignItems: 'baseline',
									gap: { base: '4', lg: '8' },
								})}
							>
								<div>
									<p
										className={css({
											...noteMonoSm,
											margin: '0',
											letterSpacing: '0.04em',
										})}
									>
										my-web-2026 · /stack
									</p>
									<h1
										id="stack-hero-title"
										className={css(pageTitleFlush, {
											marginBlockStart: '4',
											fontFamily: 'mono',
											fontSize: { base: '3xl', lg: '5xl' },
											fontWeight: '700',
										})}
									>
										開発スタック / Stack
									</h1>
								</div>
								<p
									className={css({
										margin: '0',
										marginInlineEnd: { lg: '40' },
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
							</div>
							<div className={cx(panel, css({ marginBlockStart: '8', padding: '6' }))}>
								<p className={css({ ...noteMonoSm, margin: '0 0 4', letterSpacing: '0.14em' })}>
									INDEX — {sections.length} SECTIONS
								</p>
								<StackFlow sections={sections} />
								<StackAtlas sections={sections} />
							</div>
							<p
								className={css(ledeSansLg, {
									marginBlockStart: '8',
									paddingBlockStart: '6',
									borderBlockStartWidth: '1px',
									borderBlockStartStyle: 'solid',
									borderBlockStartColor: 'border.subtle',
									maxWidth: '46rem',
									textWrap: 'pretty',
								})}
							>
								このサイトの技術選定を、採用理由と根拠ファイルへのリンク付きで記録した一覧です。version
								は package.json と profile.yaml
								から読み取り、判断の背景は各項目の「採用理由」が語ります。検討して見送った案は末尾の
								Exploration 節に分けています。
							</p>
						</div>
					</Container>
				</div>
			</header>
			<main id="main">
				{sections.map((section, index) => (
					<StackSectionBlock key={section.id} section={section} index={index + 1} />
				))}
				{/* End of ledger — the inverse closing band. */}
				<section
					className={css({
						paddingBlock: { base: '16', lg: '24' },
						background: 'bg.inverse',
						color: 'text.inverse',
						borderTopWidth: '1px',
						borderTopStyle: 'solid',
						borderTopColor: 'border.strong',
					})}
					aria-labelledby="stack-closing-heading"
				>
					<Container>
						<p className={css({ ...noteMonoSm, margin: '0', color: 'text.inverse' })}>
							END OF LEDGER
						</p>
						<div
							className={css({
								display: 'grid',
								gridTemplateColumns: { base: '1fr', lg: '7fr 5fr' },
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
									contact の verified channel から、実装の一次情報は GitHub repository からどうぞ。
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
		/* SHT.nn — one ruled ledger sheet per stack section; the
		   measuring rail carries the station flag. */
		<section
			className={sheet}
			data-testid={`stack-section-${section.id}`}
			aria-labelledby={`stack-section-${section.id}`}
		>
			<div className={rail} aria-hidden="true">
				<span className={stationFlag}>
					STN.{String(index).padStart(2, '0')} — {section.titleEn.toUpperCase()}
				</span>
			</div>
			<div>
				<Container>
					<span className={sheetTag}>
						SHT.{String(index).padStart(2, '0')} / {section.titleEn.toUpperCase()} —{' '}
						{section.items.length}
					</span>
					<div className={css({ marginBlockStart: '6', paddingBlock: { base: '10', lg: '14' } })}>
						{/* Issue #1266 round 3 — the station header is a
						    full-width ruled band, not a side rail: sheet
						    number, title block, and item count share one
						    baseline, the description closes the band, and
						    the parts register runs the full measure
						    beneath it. */}
						<div
							className={css({
								display: 'flex',
								alignItems: 'baseline',
								gap: { base: '4', lg: '10' },
								flexWrap: 'wrap',
								paddingBlockEnd: '6',
								borderBottomWidth: '2px',
								borderBottomStyle: 'solid',
								borderBottomColor: 'border.strong',
							})}
						>
							<p className={css({ ...noteMonoSm, margin: '0' })}>
								SHT.{String(index).padStart(2, '0')}
							</p>
							<h2
								id={`stack-section-${section.id}`}
								className={css({
									margin: '0',
									flex: '1 1 20rem',
									minWidth: '0',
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
							<p className={css({ ...noteMonoSm, margin: '0', whiteSpace: 'nowrap' })}>
								{section.items.length} ITEMS
							</p>
						</div>
						<p
							className={css({
								margin: '4 0 0',
								maxWidth: '46rem',
								fontFamily: 'sans',
								fontSize: 'sm',
								lineHeight: '1.6',
								color: 'text.muted',
								textWrap: 'pretty',
							})}
						>
							{section.description}
						</p>
						{/* The ruled parts ledger — one continuous sheet,
						    no alternating surface bands. */}
						<Stack
							as="ul"
							gap="0"
							data-testid={`stack-items-${section.id}`}
							className={cx(
								listResetClassName,
								css({
									marginBlockStart: '8',
									borderTopWidth: '2px',
									borderTopStyle: 'solid',
									borderTopColor: 'border.strong',
									borderBlockEndWidth: '2px',
									borderBlockEndStyle: 'solid',
									borderBlockEndColor: 'border.strong',
								}),
							)}
						>
							{section.items.map((item, itemIndex) => (
								<StackItemRow key={item.id} item={item} index={itemIndex + 1} />
							))}
						</Stack>
					</div>
				</Container>
			</div>
		</section>
	);
}

function StackItemRow({ item, index }: { item: StackItemView; index: number }) {
	return (
		<Split
			as="li"
			rowGap="4"
			separated
			data-testid={`stack-item-${item.id}`}
			className={css({ paddingBlock: '6' })}
		>
			<div
				className={css({
					display: 'flex',
					flexDirection: 'column',
					gap: '2',
					alignItems: 'flex-start',
					minWidth: '0',
				})}
			>
				<span
					aria-hidden="true"
					className={css({
						...eyebrowMonoXsLoose,
						fontFamily: 'mono',
						color: 'text.muted',
					})}
				>
					{String(index).padStart(2, '0')}
				</span>
				<h3
					className={css({
						margin: '0',
						fontFamily: 'heading',
						fontSize: 'xl',
						fontWeight: '700',
						color: 'text.default',
					})}
				>
					{item.name}
				</h3>
				<VersionBadge version={item.version} />
			</div>
			<Stack gap="3" className={css({ minWidth: '0' })}>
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
				{/* Issue #1320 — the 採用理由 is the page's decision
				    content, not a footnote: it gets a mono eyebrow label
				    and default-ink body copy instead of the muted note
				    style, so the reason reads before the evidence
				    links rather than after them. */}
				<div className={css(vStackGap1)} data-testid={`stack-reason-${item.id}`}>
					<span className={css(eyebrowMonoXs)}>採用理由</span>
					<p className={css(bodySansSmLoose)}>{item.reason}</p>
				</div>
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
		</Split>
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
