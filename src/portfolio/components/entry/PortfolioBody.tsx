import { css } from '../../../../styled-system/css';
import { CodeBlock } from '../../../editorial/blocks/table.tsx';
import { TextLink } from '../../../editorial/primitives/feedback/TextLink.tsx';
import { Stack } from '../../../editorial/primitives/layout/Flow.tsx';
import { eyebrowMonoXs } from '../../../editorial/primitives/type/shared-styles.ts';
import { recordingLabel, reviewedDestination } from '../../data/exhibit.ts';
import type { PortfolioBodyBlock, PortfolioLink, PortfolioMedia } from '../../data/schema.ts';
import { classifyHref, parseMarkdown } from '../../markdown/lexer.ts';
import {
	composeVideoEmbedUrl,
	composeVideoWatchUrl,
	parseYouTubeVideoId,
} from '../../media/facade.ts';
import { DEFAULT_SITE_ORIGIN, PortfolioMarkdown, headingClass } from '../Markdown.tsx';
import { PortfolioVideoFacade } from '../PortfolioVideoFacade.tsx';
import { ReviewedDestination } from '../ReviewedDestination.tsx';
import { PortfolioMediaFigure } from '../lists/Media.tsx';

/**
 * PortfolioBody — the v2 ordered body (Issue #1473, ADR-0031).
 *
 * Renders `project.bodyBlocks` exactly as the author composed it in
 * Notion: headings, prose, lists, quotes, code, rules, media, videos
 * and links in document order. This is the authored-content surface —
 * the `exhibit.ts` migration-artifact cleaners are NEVER applied here
 * (their scope contract covers only provable legacy-migration bodies).
 *
 * Text-ish blocks delegate to `PortfolioMarkdown` so inline markup,
 * link classification and the refused-link treatment stay identical
 * to the six-section path. Structural blocks (headings, media,
 * video, link rows, rules) and code samples render directly because
 * the Markdown grammar has no block for "an image the author placed
 * here" — and re-wrapping code in a fence would re-parse it.
 */
export interface PortfolioBodyProps {
	blocks: readonly PortfolioBodyBlock[];
	/** The project's media rows — `media` blocks resolve by `r2Key`. */
	media: readonly PortfolioMedia[];
	/**
	 * The project's selected playable video, when the detail page
	 * resolved one (Issue #1740). The generated YouTube cover is
	 * redundant only when it can be tied to THIS video — without it
	 * the still stays, because nothing proves the frame duplicates.
	 */
	videoCover?: { title: string; id: string };
}

/**
 * The body heading ladder — the same register `PortfolioMarkdown`
 * uses for its `h3`–`h5` (Issue #1618): the page reserves `h1`/`h2`
 * for the work title and its own sections, so an authored Notion
 * heading is a body sub-heading. Notion level 1→`h3`, 2→`h4`,
 * 3→`h5`. The class itself is `Markdown.tsx`'s exported `headingClass`
 * so the ladder cannot drift between the two body surfaces.
 */
function BodyHeading({ level, text }: { level: 1 | 2 | 3; text: string }) {
	const className = headingClass(level);
	if (level === 1) return <h3 className={className}>{text}</h3>;
	if (level === 2) return <h4 className={className}>{text}</h4>;
	return <h5 className={className}>{text}</h5>;
}

const ruleClass = css({
	border: 'none',
	borderBlockStartWidth: '1px',
	borderBlockStartColor: 'border.subtle',
	borderBlockStartStyle: 'solid',
	margin: '0',
	maxWidth: '640px',
});

function BodyVideo({ url, label }: { url: string; label: string | null }) {
	// Same facade contract as the hero video (Issue #870): only a
	// validated YouTube id becomes a frame; anything else is a link.
	const id = parseYouTubeVideoId(url);
	if (id !== null) {
		return (
			<Stack gap="3">
				<PortfolioVideoFacade
					video={{
						id,
						embedUrl: composeVideoEmbedUrl(id),
						link: {
							id: `body-video:${url}`,
							kind: 'video',
							label,
							url,
							displayOrder: 0,
						},
					}}
				/>
				{/* Issue #1740 — a blocked or failed frame still leaves the
				    visitor a way to the same video on YouTube; the iframe
				    itself cannot be relied on after a network failure. The
				    href is rebuilt from the validated id, not the raw URL. */}
				<TextLink href={composeVideoWatchUrl(id)} target="_blank" rel="noopener noreferrer">
					YouTubeで見る
				</TextLink>
			</Stack>
		);
	}
	return <BodyLink label={label ?? url} url={url} kind="video" />;
}

function BodyLink({ label, url, kind }: { label: string; url: string; kind: 'link' | 'video' }) {
	const destination = reviewedDestination(url);
	if (destination) return <ReviewedDestination destination={destination} />;
	return (
		<TextLink
			href={url}
			target="_blank"
			rel="noopener noreferrer"
			className={css({
				display: 'inline-flex',
				gap: '3',
				alignItems: 'baseline',
				flexWrap: 'wrap',
				minWidth: '0',
				maxWidth: '100%',
				overflowWrap: 'anywhere',
			})}
		>
			<span className={css(eyebrowMonoXs)}>{kind === 'video' ? 'Video' : 'Link'}</span>
			<span>{label}</span>
		</TextLink>
	);
}

function listMarkdown(block: Extract<PortfolioBodyBlock, { type: 'list' }>): string {
	return block.items.map((item, i) => `${block.ordered ? `${i + 1}.` : '-'} ${item}`).join('\n');
}

// Only standalone destinations replace generated links. A prose mention or code sample is not a CTA.
export function authoredLinkUrls(blocks: readonly PortfolioBodyBlock[]): ReadonlySet<string> {
	const urls = new Set<string>();
	for (const block of blocks) {
		if (block.type === 'link') urls.add(block.url);
		if (block.type !== 'list') continue;
		for (const list of parseMarkdown(listMarkdown(block))) {
			if (list.kind !== 'list') continue;
			for (const item of list.items) {
				const [link] = item;
				if (item.length !== 1 || link?.kind !== 'link') continue;
				const verdict = classifyHref(link.href, DEFAULT_SITE_ORIGIN);
				if (verdict.outcome === 'allowed') urls.add(verdict.href);
			}
		}
	}
	return urls;
}

export function promoteDevelopLinks(
	blocks: readonly PortfolioBodyBlock[],
	links: readonly PortfolioLink[],
): { blocks: readonly PortfolioBodyBlock[]; items: readonly string[] } {
	const destinations = new Set(
		links
			.filter(
				(link) => (link.kind === 'demo' || link.kind === 'repo') && !reviewedDestination(link.url),
			)
			.map((link) => link.url),
	);
	const items: string[] = [];
	const remaining: PortfolioBodyBlock[] = [];
	for (const block of blocks) {
		if (block.type !== 'list' || block.ordered) {
			remaining.push(block);
			continue;
		}
		const rest = block.items.filter((item) => {
			if (/^\s|[\r\n]/.test(item)) return true;
			const parsed = parseMarkdown(`- ${item}`);
			if (parsed.length !== 1 || parsed[0]?.kind !== 'list' || parsed[0].ordered) return true;
			const inline = parsed[0].items[0];
			if (inline?.length !== 1 || inline[0]?.kind !== 'link') return true;
			const href = inline[0].href;
			const verdict = classifyHref(href, DEFAULT_SITE_ORIGIN);
			if (!destinations.has(href) || verdict.outcome !== 'allowed' || verdict.href !== href) {
				return true;
			}
			const recording = recordingLabel(href);
			items.push(recording ? `[${recording}](${href})` : item);
			return false;
		});
		if (rest.length) remaining.push({ ...block, items: rest });
	}
	return { blocks: remaining, items };
}

/** Whitespace-insensitive comparison for author-supplied strings. */
function squashWhitespace(value: string): string {
	return value.replace(/\s+/g, ' ').trim();
}

/**
 * Is this media block the generated YouTube cover of the video that
 * immediately follows it (Issue #1740)?
 *
 * The ingest writes the video's thumbnail as a cover whose alt and
 * caption are both `<title> — YouTubeサムネイル`, stored under a
 * `/thumbnail/` key. When the body then embeds the same video, the
 * still is the same frame twice — once as an image, once as the
 * player — so it is dropped.
 *
 * Every clause is required, because each one is a way the pair can be
 * something OTHER than the generated duplicate: authored imagery may
 * share the thumbnail path or the caption slot, the adjacent video
 * may be a different work, and a project with no resolved video has
 * no proof the still duplicates anything. On any mismatch the figure
 * renders exactly as before.
 */
function isGeneratedVideoCover(
	entry: PortfolioMedia,
	next: PortfolioBodyBlock | undefined,
	videoCover: { title: string; id: string } | undefined,
): boolean {
	if (videoCover === undefined) return false;
	if (!entry.isCover || !entry.r2Key.includes('/thumbnail/')) return false;
	if (entry.caption !== entry.alt || !entry.alt.endsWith(' — YouTubeサムネイル')) return false;
	if (next?.type !== 'video') return false;
	if (parseYouTubeVideoId(next.url) !== videoCover.id) return false;
	return (
		squashWhitespace(entry.alt) === squashWhitespace(`${videoCover.title} — YouTubeサムネイル`)
	);
}

export function PortfolioBody({ blocks, media, videoCover }: PortfolioBodyProps) {
	const mediaByKey = new Map(media.map((entry) => [entry.r2Key, entry]));
	return (
		<Stack gap="6">
			{blocks.map((block, index) => {
				const key = `body-${index}`;
				switch (block.type) {
					case 'heading':
						return <BodyHeading key={key} level={block.level} text={block.text} />;
					case 'paragraph':
						return <PortfolioMarkdown key={key} source={block.markdown} />;
					case 'quote':
						return <PortfolioMarkdown key={key} source={`> ${block.markdown}`} />;
					case 'list':
						return <PortfolioMarkdown key={key} source={listMarkdown(block)} />;
					case 'code':
						// Literal render, never re-parsed as Markdown: wrapping
						// the sample in a fixed fence would let a ``` line inside
						// it close the fence early and turn following text —
						// including unapproved link destinations — into live
						// Markdown the publication contract never policed.
						return <CodeBlock key={key} language={block.language || undefined} code={block.code} />;
					case 'divider':
						return <hr key={key} className={ruleClass} />;
					case 'media': {
						const entry = mediaByKey.get(block.r2Key);
						// The contract proved the key exists in the record's
						// media list; a miss means the merged project lost a
						// row — render nothing rather than a broken figure.
						if (!entry) return null;
						if (isGeneratedVideoCover(entry, blocks[index + 1], videoCover)) return null;
						return <PortfolioMediaFigure key={key} media={entry} loading="lazy" />;
					}
					case 'video':
						return <BodyVideo key={key} url={block.url} label={block.label} />;
					case 'link':
						return <BodyLink key={key} label={block.label} url={block.url} kind="link" />;
				}
			})}
		</Stack>
	);
}
