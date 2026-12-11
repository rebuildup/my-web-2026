import { css, cx } from '../../../../styled-system/css';
import { PageSection } from '../../../editorial/primitives/blocks/PageSection.tsx';
import { SectionHeading } from '../../../editorial/primitives/blocks/SectionHeading.tsx';
import { SkipLink } from '../../../editorial/primitives/blocks/SkipLink.tsx';
import { Badge } from '../../../editorial/primitives/controls/Badge.tsx';
import { TextLink } from '../../../editorial/primitives/feedback/TextLink.tsx';
import { Cluster, Stack, listResetClassName } from '../../../editorial/primitives/layout/Flow.tsx';
import { Grid, GridItem } from '../../../editorial/primitives/layout/Grid.tsx';
import { MaterialSymbol } from '../../../editorial/primitives/media/Symbol.tsx';
import { ARROW_FORWARD_PATH } from '../../../editorial/primitives/media/materialSymbolPaths.ts';
import {
	eyebrowMonoXs,
	eyebrowMonoXsLoose,
	focusRing,
	rowWrapGap3,
	tagMonoXsCaps,
	vStackGap6,
} from '../../../editorial/primitives/type/shared-styles.ts';
import { PinnedArtifact } from '../../../editorial/workshop/artifact.tsx';
import type { CanonWork } from '../../../editorial/workshop/canon.ts';
import {
	JobTicket,
	StencilTag,
	workshopPrimaryActionClassName,
	workshopSecondaryActionClassName,
} from '../../../editorial/workshop/devices.tsx';
import { WorkshopInk } from '../../../editorial/workshop/ink.tsx';
import { MeltyFigure } from '../../../editorial/workshop/melty.tsx';
import { workshopTextures } from '../../../editorial/workshop/surfaces/textures.ts';
import { isFacetDerivedRole } from '../../data/kind-labels.ts';
import type { PortfolioAdjacent, PortfolioProject } from '../../data/schema.ts';
import { FACET_LABEL, LINK_LABEL } from '../../data/vocabulary.ts';
import { classifyHref } from '../../markdown/lexer.ts';
import { selectPortfolioVideo } from '../../media/facade.ts';
import { DEFAULT_SITE_ORIGIN, PortfolioMarkdown } from '../Markdown.tsx';
import { PortfolioVideoFacade } from '../PortfolioVideoFacade.tsx';
import { PortfolioMediaFigure } from '../lists/Media.tsx';
import { PortfolioEvidenceNotice } from './PortfolioEvidenceNotice';

/**
 * PortfolioDetail — `/portfolio/[slug]` route surface.
 *
 * First viewport contract:
 *   - Project name (h1)
 *   - One-sentence summary
 *   - Role (only when a role is recorded) + period + facet pills
 *   - Representative media (cover)
 *   - Primary link
 *
 * Below-the-fold: data-driven Markdown sections — Motivation,
 * Architecture, Constraints, Implementation, Evidence,
 * Retrospective. Each section is **omitted when its markdown
 * body is empty** (the loader stores `null` for absent fields).
 *
 * The Markdown renderer intentionally omits every structure that
 * Portfolio bodies do not need (tables, images inline, footnotes,
 * raw HTML). External links are classified by origin and get
 * `target=_blank rel=noopener noreferrer`.
 */
export interface PortfolioDetailProps {
	project: PortfolioProject;
	adjacent: PortfolioAdjacent;
	/**
	 * Optional §15 canon record for lead works (supplies curated
	 * work-native material, verified labeled actions, honest blueprint
	 * diagram, and related-work pointers).
	 */
	canonWork?: CanonWork;
	/**
	 * The work's primary operation, promoted to a button in the hero
	 * work order (goal §15.3 Work detail). Optional — absent the hero
	 * renders the plain text link it has always rendered.
	 */
	primaryAction?: { readonly label: string; readonly href: string; readonly external?: boolean };
}

const SECTION_DEFINITIONS: ReadonlyArray<{
	id: string;
	eyebrow: string;
	title: string;
	/**
	 * Optional muted line under the heading — used where the section
	 * pairs prose with an artifact (Issue #1266 round-2 review), so
	 * the reader knows the frames beside the text are its result.
	 */
	description?: string;
	field: keyof Pick<
		PortfolioProject,
		| 'motivationMd'
		| 'architectureMd'
		| 'constraintsMd'
		| 'implementationMd'
		| 'evidenceMd'
		| 'retrospectiveMd'
	>;
}> = [
	{
		id: 'motivation',
		eyebrow: '01',
		title: '動機 / Motivation',
		field: 'motivationMd',
	},
	{
		id: 'architecture',
		eyebrow: '02',
		title: '設計 / Architecture',
		field: 'architectureMd',
	},
	{
		id: 'constraints',
		eyebrow: '03',
		title: '制約 / Constraints',
		field: 'constraintsMd',
	},
	{
		id: 'implementation',
		eyebrow: '04',
		title: '実装 / Implementation',
		description:
			'採用した判断を説明し、右の pinned frame がその結果として公開されている画面です。判断と結果を同じ区画で対にして読めます。',
		field: 'implementationMd',
	},
	{
		id: 'evidence',
		eyebrow: '05',
		title: '成果 / Evidence',
		description:
			'判断が実現したことを確認できる資料です。成果を確認できる先と参考資料は、この区画の末尾にひとまとめにしてあります。',
		field: 'evidenceMd',
	},
	{
		id: 'retrospective',
		eyebrow: '06',
		title: '振り返り / Retrospective',
		field: 'retrospectiveMd',
	},
];

/**
 * Issue #1266 design-fix — the Links rail (§07) is the canonical
 * home for a project's outbound URLs. When a case-study body links
 * the SAME url inline, the reader meets the destination twice: once
 * mid-prose, once in the rail. `stripProjectLinks` unwraps those
 * inline links to their text — the sentence keeps its words, the
 * rail keeps the link. URLs that are NOT in `project.links` are
 * untouched, so a body may still cite outside material.
 */
function stripProjectLinks(source: string, urls: ReadonlySet<string>): string {
	if (urls.size === 0) return source;
	return source.replace(/\[([^\]]*)\]\(([^)\s]+)\)/g, (match, text: string, url: string) => {
		// A markdown href may carry sentence punctuation the stored
		// link row does not (`…/repo.` vs `…/repo`); compare both.
		const bare = url.replace(/[.,;:!?)\]]+$/, '');
		return urls.has(url) || urls.has(bare) ? text : match;
	});
}

/**
 * Issue #1266 round-3 review — the evidence packet's unit is the
 * DESTINATION THE PROSE CITES, not the project's link rows. The
 * evidence markdown names what each URL confirms ("アーキテクチャ",
 * "README：機能・利用方法") at the link itself, so the packet is
 * built by reading those citations back out of the body: deduped by
 * URL, each entry carrying the author's own label — what checking
 * that link verifies — instead of repeating the bare `project.links`
 * rows the prose already unwraps to text.
 */
interface EvidenceCitation {
	/** Canonical comparison key (trailing punctuation / slashes removed). */
	readonly key: string;
	/** The href as the author wrote it, minus sentence punctuation. */
	readonly url: string;
	/** The markdown link text — what following this link confirms. */
	readonly label: string;
}

const MD_LINK_PATTERN = /\[([^\]]+)\]\(([^)\s]+)\)/g;

/** Strip sentence punctuation and trailing slashes for URL comparison only. */
function canonicalUrlKey(url: string): string {
	return url.replace(/[.,;:!?)\]]+$/, '').replace(/\/+$/, '');
}

/** Every match key a stored URL or markdown href may be compared under. */
function urlMatchKeys(url: string): string[] {
	const bare = url.replace(/[.,;:!?)\]]+$/, '');
	return [...new Set([url, bare, canonicalUrlKey(url), canonicalUrlKey(bare)])];
}

function citationLabel(raw: string): string {
	return raw.replace(/[*_`~]/g, '').trim();
}

function extractEvidenceCitations(source: string): EvidenceCitation[] {
	const citations: EvidenceCitation[] = [];
	const seen = new Set<string>();
	for (const match of source.matchAll(MD_LINK_PATTERN)) {
		const raw = (match[2] ?? '').trim();
		if (raw === '') continue;
		const bare = raw.replace(/[.,;:!?)\]]+$/, '');
		const key = canonicalUrlKey(raw);
		if (key === '' || seen.has(key)) continue;
		seen.add(key);
		citations.push({ key, url: bare === '' ? raw : bare, label: citationLabel(match[1] ?? '') });
	}
	return citations;
}

/**
 * Issue #1266 round-5 — split a case-study body into its paragraph
 * blocks (blank-line separated). Markdown constructs that could not
 * survive a mid-paragraph split stay intact: lists are not
 * blank-line separated, and a heading travels with the paragraph
 * that follows it inside the same block only when the author left
 * no blank line — either way every returned chunk is still a valid
 * markdown fragment `PortfolioMarkdown` can render on its own.
 */
function splitMarkdownBlocks(source: string): string[] {
	return source
		.split(/\n[ \t]*\n+/)
		.map((block) => block.trim())
		.filter((block) => block !== '');
}

/**
 * Partition blocks into `parts` contiguous, near-equal groups —
 * the pairing unit for 「実装」: decision prose chunk `i` sits beside
 * shipped frame `i`, in page order. Count-balanced (not
 * length-balanced) so a short decisive sentence is not swallowed
 * by a long neighbouring paragraph; callers only invoke this when
 * `blocks.length >= parts`, so every group is non-empty.
 */
function partitionMarkdownBlocks(blocks: readonly string[], parts: number): string[] {
	const groups: string[][] = Array.from({ length: parts }, () => []);
	blocks.forEach((block, index) => {
		const group = Math.min(parts - 1, Math.floor((index * parts) / blocks.length));
		groups[group]?.push(block);
	});
	return groups.map((group) => group.join('\n\n'));
}

/**
 * Issue #1266 round-6 review — is this block ONLY markdown heading
 * lines? A heading that introduces prose stays with its prose inside
 * one block only when the author left no blank line; a lone heading
 * block is a label for whatever FOLLOWS it, so it is kept only while
 * a later block still carries readable text.
 */
function isHeadingOnlyBlock(source: string): boolean {
	const lines = source
		.split('\n')
		.map((line) => line.trim())
		.filter((line) => line !== '');
	return lines.length > 0 && lines.every((line) => /^#{1,6}\s/.test(line));
}

/**
 * Issue #1266 round-6 review — does the block still say something a
 * reader can read once every markdown link is unwrapped to its text?
 * A block that is ONLY links ("- [GitHub](…)\n- [Website](…)")
 * leaves punctuation behind and nothing else; its destinations now
 * live in the consolidated evidence packet, so printing the bare
 * words would be a second, link-less copy of the same list.
 */
function hasReadableText(source: string): boolean {
	const withoutLinks = source.replace(/\[[^\]]*\]\([^)\s]*\)/g, '');
	// Strip markup punctuation, digits and whitespace; whatever
	// survives (letters, CJK) is text a reader can actually read.
	return withoutLinks.replace(/[#*_~`|\-[\]{}()<>:;,.!?'"/\\=+\d\s]/g, '') !== '';
}

/**
 * The evidence section's prose blocks for the consolidated-packet
 * layout (Issue #1266 round-6 review): link-only blocks are dropped
 * (the packet carries their destinations once), a heading-only block
 * survives only while a LATER block still carries readable text —
 * a heading whose whole subject was a link list would otherwise
 * float above the packet naming nothing.
 */
function evidenceProseBlocks(
	source: string,
	strip: (md: string) => string,
): { key: string; markdown: string }[] {
	const blocks = splitMarkdownBlocks(source);
	const readable = blocks.map((block) => hasReadableText(block));
	return blocks
		.map((block, index) => ({ block, index }))
		.filter(({ block, index }) => {
			if (isHeadingOnlyBlock(block)) {
				return readable.slice(index + 1).some(Boolean);
			}
			return readable[index] === true;
		})
		.map(({ block, index }) => ({
			key: `evidence-block-${index}`,
			markdown: strip(block),
		}))
		.filter((entry) => entry.markdown.trim() !== '');
}

/**
 * One confirming destination inside the evidence citation cluster —
 * the `<li>` the pinned packet used to inline. Round-5 co-locates the
 * cluster with the prose block that cites it, so the entry renderer
 * is shared by every cluster instead of living inside one packet.
 */
function EvidenceCitationEntry({
	citation,
	project,
}: {
	citation: EvidenceCitation;
	project: PortfolioProject;
}) {
	const projectLink = project.links.find((link) => canonicalUrlKey(link.url) === citation.key);
	const verdict = classifyHref(citation.url, DEFAULT_SITE_ORIGIN);
	const entryClass = css({
		display: 'flex',
		flexDirection: 'column',
		gap: '1',
		minWidth: '0',
		color: 'text.accent',
		textDecoration: 'underline',
		textUnderlineOffset: '0.18em',
		textDecorationThickness: '1px',
		_hover: { textDecorationThickness: '2px' },
		_focusVisible: focusRing,
	});
	const entryBody = (
		<>
			<span className={css(eyebrowMonoXs)}>
				{projectLink ? LINK_LABEL[projectLink.kind] : 'Source'}
			</span>
			{/* Round-4 — the label states what checking this link
			    confirms; when the author cited the bare URL as its own
			    text, the URL line below already says it — printing the
			    label too would show the same destination twice in one
			    entry. */}
			{citation.label !== '' && citation.label !== citation.url ? (
				<span
					className={css({
						fontFamily: 'sans',
						fontSize: 'md',
						fontWeight: '600',
						overflowWrap: 'anywhere',
					})}
				>
					{citation.label}
				</span>
			) : null}
			<span
				className={css({
					fontFamily: 'mono',
					fontSize: 'xs',
					letterSpacing: '0.02em',
					color: 'text.muted',
					overflowWrap: 'anywhere',
				})}
			>
				{citation.url}
			</span>
		</>
	);
	return (
		<li key={citation.key}>
			{verdict.outcome === 'allowed' ? (
				<a
					href={verdict.href}
					target={verdict.target === '_blank' ? '_blank' : undefined}
					rel={verdict.rel === '' ? undefined : verdict.rel}
					className={entryClass}
				>
					{entryBody}
				</a>
			) : (
				<span
					className={css({
						display: 'flex',
						flexDirection: 'column',
						gap: '1',
					})}
				>
					{entryBody}
				</span>
			)}
		</li>
	);
}

/**
 * Issue #1266 round-6 review — one labelled citation group inside
 * the consolidated evidence packet. The packet is the section's
 * single destination list; the label says WHICH kind of confirmation
 * the entries are (the project's own published surfaces vs. the
 * background reading around them), so 成果 and 参考資料 each appear
 * exactly once instead of scattered per prose block.
 */
function EvidenceLinkGroup({
	label,
	citations,
	project,
}: {
	label: string;
	citations: readonly EvidenceCitation[];
	project: PortfolioProject;
}) {
	if (citations.length === 0) return null;
	return (
		<div className={css({ minWidth: '0' })}>
			<p className={css(eyebrowMonoXs)}>{label}</p>
			<Stack as="ul" gap="3" className={listResetClassName}>
				{citations.map((citation) => (
					<EvidenceCitationEntry key={citation.key} citation={citation} project={project} />
				))}
			</Stack>
		</div>
	);
}

export function PortfolioDetail({
	project,
	adjacent,
	canonWork,
	primaryAction,
}: PortfolioDetailProps) {
	const cover = project.media.find((m) => m.isCover) ?? project.media[0] ?? null;
	const coverIndex = cover === null ? -1 : project.media.indexOf(cover);
	// The screens rail — the work's own non-cover media, publishable
	// rows only. These are the frames the Implementation section pins
	// beside its prose so a decision and its result read together
	// (Issue #1266 design-fix: implementation/evidence used to be
	// full-width text bands with no artifact).
	const screens = project.media.filter((m, i) => i !== coverIndex && m.url !== null).slice(0, 2);
	// Every comparison variant of every stored link URL, so the prose
	// stripper matches a markdown href whether or not it carries
	// sentence punctuation or a trailing slash the row does not.
	const linkUrls = new Set(project.links.flatMap((link) => urlMatchKeys(link.url)));
	// Issue #1266 round-3 design review — the evidence section's
	// CONFIRMING destinations are the citations inside its own
	// markdown, deduped by URL and labelled by what the author says
	// each one verifies. They move forward into the pinned packet
	// beside the prose (成果 / Evidence reads as "here is the claim,
	// here is where to check it"), and every cited URL leaves the §07
	// rail so no destination is presented twice — the same
	// no-duplication contract `stripProjectLinks` keeps inside the
	// prose. A `project.links` row the evidence body does NOT cite
	// stays in the rail.
	const evidenceSource = project.evidenceMd ?? '';
	const evidenceCitations = extractEvidenceCitations(evidenceSource);
	const citationKeys = new Set(evidenceCitations.map((citation) => citation.key));
	const evidenceUrls = new Set(evidenceCitations.flatMap((citation) => urlMatchKeys(citation.url)));
	// Issue #1266 round-5 — a destination the evidence section cites
	// must appear ONCE on the page: strip those URLs from EVERY prose
	// body, not only the evidence section's own. A URL repeated in
	// 動機 / 実装 / 振り返り prose would otherwise print a second
	// time beside the confirming citation, which is exactly the
	// duplicated-destination defect the review flagged.
	const proseStripUrls = new Set([...linkUrls, ...evidenceUrls]);
	const dedupeAll = (md: string) => stripProjectLinks(md, proseStripUrls);
	const railLinks = project.links.filter((link) => !citationKeys.has(canonicalUrlKey(link.url)));
	// Issue #1266 round-6 review — the evidence packet is now ONE
	// consolidated list at the section's end, split into the two
	// kinds of confirmation the review named: destinations that ARE
	// the project's own declared surfaces (`project.links` rows —
	// the repository, the live site: what the outcome IS) lead as
	// 成果, and every other cited URL follows as 参考資料. Each
	// category prints exactly once; the per-block packets of round 5
	// are gone.
	const declaredLinkKeys = new Set(project.links.map((link) => canonicalUrlKey(link.url)));
	const outcomeCitations = evidenceCitations.filter((citation) =>
		declaredLinkKeys.has(citation.key),
	);
	const referenceCitations = evidenceCitations.filter(
		(citation) => !declaredLinkKeys.has(citation.key),
	);
	// Issue #870: a `kind: 'video'` link whose URL this repository can
	// validate gets a play affordance instead of being only a line in
	// §07. The primary link is then the first NON-video link, so the
	// first viewport does not say "Video" twice. A page whose only link
	// is the video keeps the facade and drops the duplicate line.
	const video = selectPortfolioVideo(project.links);
	const primaryLink =
		project.links.find((link) => link.kind !== 'video') ??
		(video === null ? (project.links[0] ?? null) : null);
	const showAdjacent = adjacent.prev !== null || adjacent.next !== null;
	// The `Role` row exists only when a role is actually recorded
	// (Issue #813). A kind of work does not belong in this column — the
	// eyebrow word and the facet pills already carry it. The stored
	// string cannot say where it came from, so the surface applies the
	// reader-side guard (`isFacetDerivedRole`): the closed set of words
	// the legacy migration derived from `facets` is never a person's
	// role, whether or not the row carries `role_source` provenance.
	// The write path nulls those words going forward (Issue #811 /
	// `cms-merge.ts`); this guard covers rows stored before it. An
	// empty `<dd>` would be a row that claims something while saying
	// nothing, so it is dropped. The printed string is the stored
	// string, byte-exact.
	const hasRole =
		project.role !== null && project.role.trim() !== '' && !isFacetDerivedRole(project.role);
	// Issue #767 — `periodLabel` is nullable; an empty `<dd>` beside a
	// `Period` label claims a recorded period while showing nothing, so
	// the pair is dropped exactly as `Role` is.
	const hasPeriod = project.periodLabel !== null && project.periodLabel.trim() !== '';
	// Issue #1266 round-4 — the 動機 brief card hands off to 実装:
	// the motivation section is a short pinned statement, so it
	// carries an explicit forward anchor into the section where the
	// decision becomes screens (only when that section renders).
	const hasImplementation = (project.implementationMd ?? '').trim() !== '';
	// Round-5 — the 実装 → 成果 hand-off: the implementation section
	// ends by pointing into the section where its decisions are
	// checked (only when that section actually renders).
	const hasEvidence = (project.evidenceMd ?? '').trim() !== '';
	// Issue #1278 — the hero split and the no-media fallback render the
	// same role/period `<dl>`; one element keeps the two branches from
	// drifting (and from doubling the C-4 grid signature).
	const rolePeriodList = (
		<dl
			className={css({
				margin: '0',
				display: 'grid',
				gridTemplateColumns: { base: '1fr', sm: 'auto auto auto auto' },
				columnGap: '6',
				rowGap: '2',
				fontFamily: 'sans',
				fontSize: 'sm',
				color: 'text.muted',
			})}
		>
			{hasRole ? (
				<>
					<dt className={css(tagMonoXsCaps)}>Role</dt>
					<dd className={css({ margin: '0' })}>{project.role}</dd>
				</>
			) : null}
			{hasPeriod ? (
				<>
					<dt className={css(tagMonoXsCaps)}>Period</dt>
					<dd className={css({ margin: '0' })}>{project.periodLabel}</dd>
				</>
			) : null}
		</dl>
	);
	const detailHeading = (
		<h1
			id="portfolio-detail-heading"
			lang="ja"
			className={css({
				margin: '0',
				fontFamily: 'heading',
				fontSize: 'clamp(1.75rem, 3vw, 2.5rem)',
				fontWeight: '700',
				lineHeight: '1.2',
				letterSpacing: '-0.02em',
				color: 'text.default',
				wordBreak: 'keep-all',
				overflowWrap: 'break-word',
				textWrap: 'balance',
			})}
		>
			{project.title}
		</h1>
	);
	const heroActions = canonWork?.actions ?? (primaryAction ? [primaryAction] : []);
	const hasVisualSpread = Boolean(canonWork?.material) || cover !== null || video !== null;
	const actionDeck = (
		<JobTicket tilt={0.6} tone="paperShade">
			<div className={css({ display: 'flex', flexDirection: 'column', gap: '4', minWidth: '0' })}>
				{canonWork ? (
					<div
						className={css({
							display: 'flex',
							flexDirection: 'column',
							gap: '1',
							paddingBlockEnd: '3',
							borderBottomWidth: '1px',
							borderBottomStyle: 'solid',
							borderBottomColor: 'border.subtle',
						})}
					>
						<p
							lang="ja"
							className={css({
								margin: '0',
								fontFamily: 'sans',
								fontSize: 'sm',
								fontWeight: '700',
								color: 'text.default',
							})}
						>
							{`担当: ${canonWork.roleJa}`}
						</p>
						<p
							className={css({
								margin: '0',
								fontFamily: 'mono',
								fontSize: 'xs',
								color: 'text.muted',
							})}
						>
							{`${canonWork.year} · ${canonWork.evidenceSummaryJa}`}
						</p>
					</div>
				) : null}

				{!canonWork && (hasRole || hasPeriod) ? rolePeriodList : null}

				<Cluster aria-label="facets" gap="2">
					{project.facets.map((facet) => (
						<Badge
							key={facet}
							tone={project.pinned && facet === project.facets[0] ? 'accent' : 'neutral'}
						>
							{FACET_LABEL[facet] ?? facet}
						</Badge>
					))}
				</Cluster>

				{heroActions.length > 0 ? (
					<div className={css({ display: 'flex', flexDirection: 'column', gap: '2.5' })}>
						{heroActions.map((action, index) => (
							<a
								key={action.href}
								href={action.href}
								target={action.external ? '_blank' : undefined}
								rel={action.external ? 'noopener noreferrer' : undefined}
								data-testid={index === 0 ? 'portfolio-detail-primary-action' : undefined}
								className={cx(
									index === 0 ? workshopPrimaryActionClassName : workshopSecondaryActionClassName,
									css({ width: '100%', justifyContent: 'space-between' }),
								)}
							>
								<span>{action.label}</span>
								<MaterialSymbol d={ARROW_FORWARD_PATH} size={16} />
							</a>
						))}
					</div>
				) : primaryLink ? (
					<p
						className={css({
							margin: '0',
							fontFamily: 'sans',
							fontSize: 'md',
						})}
					>
						<TextLink href={primaryLink.url} target="_blank" rel="noopener noreferrer">
							{LINK_LABEL[primaryLink.kind]}
							{primaryLink.label ? ` — ${primaryLink.label}` : ''}
						</TextLink>
					</p>
				) : null}

				{canonWork?.related && canonWork.related.length > 0 ? (
					<div
						className={css({
							paddingBlockStart: '3',
							borderTopWidth: '1px',
							borderTopStyle: 'solid',
							borderTopColor: 'border.subtle',
							display: 'flex',
							flexDirection: 'column',
							gap: '2',
						})}
					>
						<span className={css(eyebrowMonoXs)}>関連作品</span>
						<ul
							className={cx(
								listResetClassName,
								css({ display: 'flex', flexDirection: 'column', gap: '2' }),
							)}
						>
							{canonWork.related.map((rel) => (
								<li key={rel.slug}>
									<a
										href={`/portfolio/${rel.slug}`}
										className={css({
											display: 'inline-flex',
											alignItems: 'center',
											gap: '1.5',
											fontFamily: 'sans',
											fontSize: 'sm',
											fontWeight: '600',
											color: 'text.accent',
											textDecoration: 'underline',
											textUnderlineOffset: '0.18em',
											textDecorationThickness: '1px',
											_hover: { textDecorationThickness: '2px' },
											_focusVisible: focusRing,
										})}
									>
										<span>{rel.label}</span>
										<MaterialSymbol d={ARROW_FORWARD_PATH} size={14} />
									</a>
								</li>
							))}
						</ul>
					</div>
				) : null}
			</div>
		</JobTicket>
	);
	return (
		<>
			<SkipLink href="#portfolio-detail" />
			<main id="main">
				<article
					id="portfolio-detail"
					aria-labelledby="portfolio-detail-heading"
					className={css({ overflowX: 'clip' })}
				>
					{/* Issue #1266 (Proposal L) — warm workbench opening:
					    full-width crisp header above a 62/38 pinned artwork
					    plate + workshop spec/action deck spread. */}
					<PageSection
						rhythm="hero"
						hero="evidence-split"
						labelledBy="portfolio-detail-heading"
						className={css({
							backgroundColor: { base: '#ebe5d8', _dark: '#1d1a16' },
							paddingBlock: { base: '8', lg: '10' },
							borderBottomWidth: '1px',
							borderBottomStyle: 'solid',
							borderBottomColor: 'border.subtle',
							overflowX: 'clip',
						})}
					>
						<WorkshopInk>
							<div className={css(vStackGap6)}>
								{/* Top full-width header block: back link + tags + crisp h1 + role + summary */}
								<header
									className={css({
										display: 'flex',
										flexDirection: 'column',
										gap: '3',
										minWidth: '0',
									})}
								>
									<div className={css(rowWrapGap3)}>
										<a
											href="/portfolio"
											className={css({
												fontFamily: 'sans',
												fontSize: 'sm',
												fontWeight: '600',
												color: 'text.muted',
												textDecoration: 'none',
												_focusVisible: focusRing,
												_hover: {
													color: 'text.default',
													textDecoration: 'underline',
												},
											})}
										>
											← 作品一覧に戻る
										</a>
										{!canonWork && project.facets[0] ? (
											<span aria-hidden="true" className={css(eyebrowMonoXsLoose)}>
												· {FACET_LABEL[project.facets[0]]}
											</span>
										) : null}
										{canonWork ? (
											<StencilTag>{`${canonWork.mediumJa} / ${canonWork.year}`}</StencilTag>
										) : null}
									</div>
									{detailHeading}
									<p
										lang="ja"
										className={css({
											margin: '0',
											fontFamily: 'sans',
											fontSize: 'lg',
											color: 'text.muted',
											lineHeight: '1.65',
											maxWidth: '780px',
										})}
									>
										{canonWork ? canonWork.descriptionJa : project.summary}
									</p>
								</header>

								{/* Main 2-column workbench spread: 62% artwork plate / 38% spec & action deck */}
								{hasVisualSpread ? (
									<div
										className={css({
											display: 'grid',
											gridTemplateColumns: {
												base: '1fr',
												lg: 'minmax(0, 62fr) minmax(0, 38fr)',
											},
											gap: { base: '6', lg: '8' },
											alignItems: 'start',
										})}
									>
										<PinnedArtifact fastener="pin" tilt={-0.7} tone="paper">
											<div className={css(vStackGap6)}>
												{canonWork?.material ? (
													<figure className={css({ margin: '0' })}>
														<img
															src={canonWork.material.src}
															alt={canonWork.material.alt}
															width={canonWork.material.width}
															height={canonWork.material.height}
															loading="eager"
															decoding="async"
															className={css({
																display: 'block',
																width: '100%',
																height: 'auto',
																maxHeight: '520px',
																objectFit: 'contain',
																borderRadius: '2px',
																backgroundColor: 'bg.subtle',
															})}
														/>
														<figcaption
															className={css({
																marginBlockStart: '2.5',
																fontFamily: 'mono',
																fontSize: 'xs',
																color: 'text.muted',
															})}
														>
															{canonWork.material.caption}
														</figcaption>
													</figure>
												) : cover ? (
													<PortfolioMediaFigure media={cover} loading="eager" />
												) : null}
												{video ? <PortfolioVideoFacade video={video} /> : null}
											</div>
											<div
												aria-hidden="true"
												className={css({
													position: 'absolute',
													bottom: '10px',
													right: '12px',
													display: { base: 'none', lg: 'block' },
												})}
											>
												<MeltyFigure pose="break" size={56} />
											</div>
										</PinnedArtifact>

										<div className={css({ order: { base: -1, lg: 0 }, minWidth: '0' })}>
											{actionDeck}
										</div>
									</div>
								) : (
									<div className={css({ maxWidth: '34rem' })}>{actionDeck}</div>
								)}
							</div>
							{/* ADR-0019 §2.5 — an asset published without a
							    rights record says so, on the page that shows
							    the asset. */}
							<PortfolioEvidenceNotice evidenceStatus={project.evidenceStatus} />
						</WorkshopInk>
					</PageSection>
					{canonWork?.diagram ? (
						<PageSection
							labelledBy="portfolio-section-diagram"
							separator
							className={css({
								backgroundColor: 'workshop.paper',
								backgroundImage: workshopTextures.graph,
								backgroundSize: '120px 120px',
								overflowX: 'clip',
							})}
						>
							<WorkshopInk>
								<SectionHeading
									id="portfolio-section-diagram"
									eyebrow={canonWork.diagram.eyebrow}
									title={canonWork.diagram.heading}
								/>
								<PinnedArtifact
									fastener="tape"
									edge="top-left"
									tilt={-0.4}
									tone="paper"
									className={css({ maxWidth: '52rem', marginBlockStart: '6' })}
								>
									<figure className={css({ margin: '0' })}>
										<img
											src={canonWork.diagram.src}
											alt={canonWork.diagram.alt}
											width={canonWork.diagram.width}
											height={canonWork.diagram.height}
											loading="lazy"
											decoding="async"
											className={css({
												display: 'block',
												width: '100%',
												height: 'auto',
												borderRadius: '2px',
												backgroundColor: 'bg.surface',
											})}
										/>
										<figcaption
											className={css({
												marginBlockStart: '3',
												fontFamily: 'mono',
												fontSize: 'xs',
												fontWeight: '600',
												color: 'text.default',
											})}
										>
											{canonWork.diagram.caption}
										</figcaption>
									</figure>
									<p
										lang="ja"
										className={css({
											margin: '0',
											marginBlockStart: '2',
											fontFamily: 'sans',
											fontSize: 'sm',
											lineHeight: '1.65',
											color: 'text.muted',
										})}
									>
										{canonWork.diagram.note}
									</p>
								</PinnedArtifact>
							</WorkshopInk>
						</PageSection>
					) : null}
					{SECTION_DEFINITIONS.map((section) => {
						const body = project[section.field];
						if (!body || body.trim() === '') return null;
						// Issue #1266 design-fix — Implementation earns the
						// feature beat and a screens rail when the work has
						// publishable non-cover media: the prose explains the
						// build, the pinned frames beside it ARE the result,
						// so decision → artifact reads in one glance instead
						// of across two full-width text bands.
						// Round-2 review — the same pairing now names itself:
						// a stencil tag marks the rail as the decision's
						// shipped result and each frame carries its index.
						const withScreens = section.id === 'implementation' && screens.length > 0;
						// Round-6 review — a SINGLE shipped frame is the
						// section's protagonist, not a rail item: the one
						// judgment the prose records gets the screen it
						// produced, magnified, beside it.
						const singleScreen =
							section.id === 'implementation' && screens.length === 1 ? screens[0] : null;
						const withEvidencePacket = section.id === 'evidence' && evidenceCitations.length > 0;
						// Round-5 review — 実装 pairs each decision chunk
						// with ITS shipped frame instead of stacking all
						// prose left and all frames right: the markdown
						// body splits on blank lines into paragraph
						// blocks, those blocks partition into one
						// contiguous group per screen (page order kept),
						// and row `i` reads decision `i` beside frame `i`.
						// Falls back to the round-2 rail layout whenever
						// there are fewer prose blocks than frames.
						const implBlocks =
							section.id === 'implementation' ? splitMarkdownBlocks(dedupeAll(body)) : [];
						const pairedImpl =
							section.id === 'implementation' &&
							screens.length >= 2 &&
							implBlocks.length >= screens.length
								? partitionMarkdownBlocks(implBlocks, screens.length)
								: null;
						// Round-6 — the evidence prose flows as readable
						// blocks only: link-only blocks and orphaned
						// headings are dropped (the consolidated packet
						// below carries every destination once), and each
						// surviving block keeps its text with the links
						// unwrapped — the same `proseStripUrls` contract
						// the rest of the page obeys.
						const evidenceProse =
							section.id === 'evidence' && withEvidencePacket
								? evidenceProseBlocks(body, dedupeAll)
								: null;
						return (
							<PageSection
								key={section.id}
								labelledBy={`portfolio-section-${section.id}`}
								separator
								name="prose"
								rhythm={withScreens ? 'feature' : 'body'}
								// Issue #1266 — the case-study prose is the
								// workshop's notebook: graph paper under the
								// markdown body.
								className={css({
									backgroundColor: 'workshop.paper',
									backgroundImage: workshopTextures.graph,
									backgroundSize: '120px 120px',
								})}
							>
								{/* Issue #1149 — the markdown body sections are the
								    PROSE sections the composition contract's
								    CL-11 exemption is scoped to. Naming them
								    makes the exemption exact: the hero, the
								    links section and the adjacent-works section
								    are still judged. */}
								<SectionHeading
									id={`portfolio-section-${section.id}`}
									eyebrow={section.eyebrow}
									title={section.title}
									description={section.description}
								/>
								{pairedImpl ? (
									// Round-5 — decision `i` beside frame `i`,
									// top to bottom in page order: the pairing
									// is traceable instead of implied by a
									// shared column.
									<Stack gap="10">
										{pairedImpl.map((unit, i) => {
											const media = screens[i];
											if (!media) return null;
											return (
												<Grid
													key={media.r2Key}
													template="12"
													gap="6"
													columnGap={{ base: '4', lg: '10' }}
												>
													<GridItem span={{ base: 12, lg: 7 }} className={css({ minWidth: '0' })}>
														<Stack gap="3" className={css({ minWidth: '0' })}>
															<p className={css(eyebrowMonoXs)}>
																decision {String(i + 1).padStart(2, '0')}
															</p>
															<PortfolioMarkdown source={unit} />
														</Stack>
													</GridItem>
													<GridItem span={{ base: 12, lg: 5 }} className={css({ minWidth: '0' })}>
														<PinnedArtifact fastener="pin" tone="paper" tilt={i === 0 ? 0.7 : -0.7}>
															<p
																className={css({
																	margin: '0',
																	fontFamily: 'mono',
																	fontSize: 'xs',
																	letterSpacing: '0.06em',
																	textTransform: 'uppercase',
																	color: 'text.muted',
																})}
															>
																frame {String(i + 1).padStart(2, '0')} · shipped surface
															</p>
															<PortfolioMediaFigure
																media={media}
																loading="lazy"
																frameAspectRatio="16 / 10"
															/>
															<p
																className={css({
																	margin: '0',
																	fontFamily: 'sans',
																	fontSize: 'sm',
																	lineHeight: '1.6',
																	color: 'text.default',
																})}
															>
																{media.caption ?? media.alt}
															</p>
														</PinnedArtifact>
													</GridItem>
												</Grid>
											);
										})}
									</Stack>
								) : singleScreen ? (
									// Round-6 review — ONE shipped frame means ONE
									// representative judgment: the prose records
									// the decision, the magnified frame beside it
									// IS the screen region that decision produced,
									// and the caption + note annotate what to look
									// at. No rail, no second frame — the
									// judgment → screen pair reads in one glance.
									<Grid template="12" gap="6" columnGap={{ base: '4', lg: '10' }}>
										<GridItem span={{ base: 12, lg: 5 }} className={css({ minWidth: '0' })}>
											<PortfolioMarkdown source={dedupeAll(body)} />
										</GridItem>
										<GridItem span={{ base: 12, lg: 7 }} className={css({ minWidth: '0' })}>
											<PinnedArtifact fastener="pin" tone="paper" tilt={0.8}>
												<Stack gap="3">
													<StencilTag>detail — the shipped surface, enlarged</StencilTag>
													<PortfolioMediaFigure
														media={singleScreen}
														loading="lazy"
														frameAspectRatio="16 / 9"
														frameZoom={1.22}
														hideCaption
													/>
													<p
														className={css({
															margin: '0',
															fontFamily: 'sans',
															fontSize: 'sm',
															lineHeight: '1.6',
															color: 'text.default',
														})}
													>
														{singleScreen.caption ?? singleScreen.alt}
													</p>
													<p
														className={css({
															margin: '0',
															fontFamily: 'sans',
															fontSize: 'xs',
															lineHeight: '1.6',
															color: 'text.muted',
														})}
													>
														左の判断が公開面にどう現れたかを拡大して示しています。
													</p>
												</Stack>
											</PinnedArtifact>
										</GridItem>
									</Grid>
								) : withScreens ? (
									<Grid template="12" gap="6" columnGap={{ base: '4', lg: '10' }}>
										<GridItem span={{ base: 12, lg: 7 }} className={css({ minWidth: '0' })}>
											<PortfolioMarkdown source={dedupeAll(body)} />
										</GridItem>
										<GridItem span={{ base: 12, lg: 5 }} className={css({ minWidth: '0' })}>
											<Stack gap="4">
												<StencilTag>result — the shipped surface</StencilTag>
												{screens.map((media, i) => (
													<PinnedArtifact
														key={media.r2Key}
														fastener="pin"
														tone="paper"
														tilt={i === 0 ? 0.7 : -0.7}
													>
														<p
															className={css({
																margin: '0',
																fontFamily: 'mono',
																fontSize: 'xs',
																letterSpacing: '0.06em',
																textTransform: 'uppercase',
																color: 'text.muted',
															})}
														>
															{/* Issue #1266 round-4 — each frame
															    names WHERE the decision shipped,
															    not just that it shipped: the
															    caption below is the recorded
															    surface (e.g. 公開版ポートフォリオ
															    一覧（rebuildup.dev）). */}
															frame {String(i + 1).padStart(2, '0')} · shipped surface
														</p>
														<PortfolioMediaFigure
															media={media}
															loading="lazy"
															frameAspectRatio="16 / 10"
														/>
														{/* Round-3 review — the caption
														    marks WHERE the decision
														    shipped: the recorded
														    surface name reads at body
														    size (caption, falling back
														    to alt) so the judgment →
														    screen pair is traceable,
														    not a footnote. */}
														<p
															className={css({
																margin: '0',
																fontFamily: 'sans',
																fontSize: 'sm',
																lineHeight: '1.6',
																color: 'text.default',
															})}
														>
															{media.caption ?? media.alt}
														</p>
													</PinnedArtifact>
												))}
											</Stack>
										</GridItem>
									</Grid>
								) : evidenceProse ? (
									// Round-6 review — the evidence section stops
									// being a per-block catalogue: readable prose
									// flows first, then ONE pinned packet carries
									// every cited destination exactly once, split
									// into 成果 (the project's own declared
									// surfaces) and 参考資料 (the background
									// reading), each labelled so the reader knows
									// what checking it confirms.
									<Stack gap="10">
										{evidenceProse.map((entry) => (
											<PortfolioMarkdown key={entry.key} source={entry.markdown} />
										))}
										<PinnedArtifact fastener="clip" tone="paperShade" tilt={0.8}>
											<Stack gap="4">
												<StencilTag>evidence — 確認先 / references</StencilTag>
												<p
													className={css({
														margin: '0',
														fontFamily: 'sans',
														fontSize: 'sm',
														lineHeight: '1.6',
														color: 'text.muted',
													})}
												>
													この判断が実現したものを確認できる先と、背景をたどる参考資料です。
												</p>
												<EvidenceLinkGroup
													label="成果として確認できる先"
													citations={outcomeCitations}
													project={project}
												/>
												<EvidenceLinkGroup
													label="参考資料・参照ソース"
													citations={referenceCitations}
													project={project}
												/>
											</Stack>
										</PinnedArtifact>
									</Stack>
								) : section.id === 'motivation' ? (
									// Round-3 review — 動機 is usually a short
									// statement; pinned as the project's brief
									// card it stops reading as a lone paragraph
									// in a full-bleed band, and the flow into
									// 実装 stays tight.
									<PinnedArtifact
										fastener="clip"
										tone="paper"
										tilt={-0.8}
										className={css({ maxWidth: '46rem' })}
									>
										<Stack gap="4">
											<StencilTag>brief — 動機</StencilTag>
											<PortfolioMarkdown source={dedupeAll(body)} />
											{hasImplementation ? (
												// Round-4 — the brief does not dead-end:
												// it points into the 実装 section where
												// the same decision meets its screens.
												<a
													href="#portfolio-section-implementation"
													className={css({
														display: 'inline-flex',
														alignItems: 'center',
														alignSelf: 'flex-start',
														gap: '1',
														fontFamily: 'mono',
														fontSize: 'sm',
														color: 'text.default',
														textDecoration: 'none',
														_hover: { textDecoration: 'underline' },
														_focusVisible: focusRing,
													})}
												>
													この判断の実装 →
												</a>
											) : null}
										</Stack>
									</PinnedArtifact>
								) : (
									<PortfolioMarkdown source={dedupeAll(body)} />
								)}
								{section.id === 'implementation' && hasEvidence ? (
									// Round-5 — the traceable order closes:
									// 動機 → 実装 → 成果. The implementation
									// section hands off into the section
									// where its decisions are checked.
									<p className={css({ marginBlockStart: '8' })}>
										<a
											href="#portfolio-section-evidence"
											className={css({
												display: 'inline-flex',
												alignItems: 'center',
												gap: '1',
												fontFamily: 'mono',
												fontSize: 'sm',
												color: 'text.default',
												textDecoration: 'none',
												_hover: { textDecoration: 'underline' },
												_focusVisible: focusRing,
											})}
										>
											この判断の確認先 →
										</a>
									</p>
								) : null}
							</PageSection>
						);
					})}
					{railLinks.length > 0 ? (
						<PageSection
							labelledBy="portfolio-section-links"
							separator
							tone="sunken"
							// Issue #1266 — the links are the project's tag
							// rail pinned to the pegboard.
							className={css({
								backgroundImage: workshopTextures.pegboard,
								backgroundSize: '96px 96px',
							})}
						>
							<WorkshopInk>
								{/* Issue #1166 — the links are SUPPORTING material: a
							    recessed band says so without a hue. The case-study
							    body above stays on the ground (it is the page's
							    reading surface, and the markdown's own headings
							    already divide it), and the related works below lift
							    off the page as its last statement. */}
								<SectionHeading id="portfolio-section-links" eyebrow="07" title="Links" />
								<Stack as="ul" gap="3" className={listResetClassName}>
									{railLinks.map((link) => (
										<li key={link.id}>
											<a
												href={link.url}
												target="_blank"
												rel="noopener noreferrer"
												className={css({
													display: 'inline-flex',
													gap: '3',
													alignItems: 'baseline',
													// Issue #871: a URL with no break opportunity
													// (e.g. `https://github.com/rebuildup/Aulymo_v03`)
													// is one unbreakable run. Without these three
													// properties the anchor's max-content width
													// exceeds the viewport at 390px and the WHOLE
													// document scrolls sideways (measured
													// 410 / 390). `flexWrap` lets the label and the
													// URL sit on separate lines; `minWidth: 0` lets
													// the flex item shrink below its content size;
													// `overflowWrap` supplies the break opportunity
													// inside the URL itself.
													flexWrap: 'wrap',
													minWidth: '0',
													maxWidth: '100%',
													overflowWrap: 'anywhere',
													fontFamily: 'sans',
													fontSize: 'md',
													color: 'text.accent',
													textDecoration: 'underline',
													textUnderlineOffset: '0.18em',
													textDecorationThickness: '1px',
													_focusVisible: focusRing,
													_hover: { textDecorationThickness: '2px' },
												})}
											>
												<span className={css(eyebrowMonoXs)}>{LINK_LABEL[link.kind]}</span>
												<span>{link.label ?? link.url}</span>
											</a>
										</li>
									))}
								</Stack>
							</WorkshopInk>
						</PageSection>
					) : null}
					{showAdjacent ? (
						<PageSection labelledBy="portfolio-section-adjacent" separator tone="raised">
							<nav aria-labelledby="portfolio-section-adjacent">
								{/*
								 * Issue #767 — no eyebrow here. The numbered
								 * eyebrows belong to the body sections, and those
								 * are omitted when their markdown body is empty:
								 * an adjacent-only page showed a bare `08` with no
								 * `01`–`07` to belong to. The number is dropped
								 * rather than renumbered, because the visible
								 * numbering is a property of the rendered page and
								 * not of this fixed slot.
								 *
								 * The description used to name the SQL columns
								 * (`display_order`, `updated_at`); that is the
								 * implementation's vocabulary, not the reader's.
								 */}
								<SectionHeading
									id="portfolio-section-adjacent"
									title="隣接 project / Adjacent"
									description="このプロジェクトの前後に並ぶ project。"
								/>
								<Grid as="ul" columns={2} columnGap="6" rowGap="4" className={listResetClassName}>
									<li>
										{adjacent.prev ? (
											<a
												href={`/portfolio/${adjacent.prev.slug}`}
												className={css({
													display: 'flex',
													flexDirection: 'column',
													gap: '2',
													paddingBlock: '4',
													color: 'text.default',
													textDecoration: 'none',
													_focusVisible: {
														outline: '2px solid {colors.border.focus}',
														outlineOffset: '4px',
														borderRadius: '2px',
													},
													_hover: {
														textDecoration: 'underline',
													},
												})}
											>
												<span aria-hidden="true" className={css(eyebrowMonoXsLoose)}>
													← Previous
												</span>
												<span
													className={css({
														fontFamily: 'sans',
														fontSize: 'md',
														fontWeight: '600',
														color: 'text.default',
														lineHeight: '1.4',
													})}
												>
													{adjacent.prev.title}
												</span>
											</a>
										) : (
											<span
												aria-hidden="true"
												className={css({
													display: 'block',
													paddingBlock: '4',
													fontFamily: 'mono',
													fontSize: 'xs',
													letterSpacing: '0.06em',
													textTransform: 'uppercase',
													color: 'text.muted',
												})}
											>
												← First project
											</span>
										)}
									</li>
									<li>
										{adjacent.next ? (
											<a
												href={`/portfolio/${adjacent.next.slug}`}
												className={css({
													display: 'flex',
													flexDirection: 'column',
													gap: '2',
													paddingBlock: '4',
													color: 'text.default',
													textDecoration: 'none',
													textAlign: 'right',
													_focusVisible: {
														outline: '2px solid {colors.border.focus}',
														outlineOffset: '4px',
														borderRadius: '2px',
													},
													_hover: {
														textDecoration: 'underline',
													},
												})}
											>
												<span aria-hidden="true" className={css(eyebrowMonoXsLoose)}>
													Next →
												</span>
												<span
													className={css({
														fontFamily: 'sans',
														fontSize: 'md',
														fontWeight: '600',
														color: 'text.default',
														lineHeight: '1.4',
													})}
												>
													{adjacent.next.title}
												</span>
											</a>
										) : (
											<span
												aria-hidden="true"
												className={css({
													display: 'block',
													paddingBlock: '4',
													fontFamily: 'mono',
													fontSize: 'xs',
													letterSpacing: '0.06em',
													textTransform: 'uppercase',
													color: 'text.muted',
													textAlign: 'right',
												})}
											>
												Last project →
											</span>
										)}
									</li>
								</Grid>
							</nav>
						</PageSection>
					) : null}
				</article>
			</main>
		</>
	);
}
