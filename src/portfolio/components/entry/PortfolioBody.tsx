import { css } from '../../../../styled-system/css';
import { CodeBlock } from '../../../editorial/blocks/table.tsx';
import { TextLink } from '../../../editorial/primitives/feedback/TextLink.tsx';
import { Stack } from '../../../editorial/primitives/layout/Flow.tsx';
import { eyebrowMonoXs } from '../../../editorial/primitives/type/shared-styles.ts';
import { reviewedDestination } from '../../data/exhibit.ts';
import type { PortfolioBodyBlock, PortfolioMedia } from '../../data/schema.ts';
import { classifyHref, parseMarkdown } from '../../markdown/lexer.ts';
import { composeVideoEmbedUrl, parseYouTubeVideoId } from '../../media/facade.ts';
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

export function PortfolioBody({ blocks, media }: PortfolioBodyProps) {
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
