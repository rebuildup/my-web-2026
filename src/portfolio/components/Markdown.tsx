import type { ReactNode } from 'react';
import { css } from '../../../styled-system/css';
import { CodeBlock } from '../../editorial/blocks/table.tsx';
import { PublicLink } from '../../editorial/menu/PublicLink.tsx';
import { Stack } from '../../editorial/primitives/layout/Flow.tsx';
import { linkAccent } from '../../editorial/primitives/type/shared-styles.ts';
import { reviewedDestination } from '../data/exhibit.ts';
import {
	BLOCKED_LINK_CLASS,
	type MarkdownInline,
	type MarkdownLinkContext,
	classifyHref,
	parseMarkdown,
} from '../markdown/lexer.ts';
import { ReviewedDestination } from './ReviewedDestination.tsx';

/**
 * Portfolio Markdown wrapper — Issue #77.
 *
 * Renders an editor-controlled Markdown body. The Markdown lexer
 * is the minimal in-house implementation in
 * `src/portfolio/markdown/lexer.ts`; this wrapper walks the parsed
 * AST and applies the editorial visual language.
 *
 * Empty-string input renders nothing — the parent decides whether
 * to skip the surrounding `<section>`.
 *
 * `siteOrigin` controls how the renderer decides whether a link is
 * internal or external. Default value matches the canonical
 * production domain (ADR-0014).
 *
 * Refused links (Issue #451): `classifyHref` in `markdown.lexer.ts`
 * is the only href oracle. A blocked target is NOT rendered as a
 * dead `<a href="#">` — it becomes an inert `<span>` that says so,
 * carrying `data-blocked-reason` and `data-blocked-href`, so a
 * refused URL is visible to the author and to a reviewer instead of
 * silently disappearing behind an anchor.
 */
export interface PortfolioMarkdownProps {
	source: string;
	siteOrigin?: string;
}

/**
 * Canonical production origin (ADR-0014).
 *
 * Exported so the fixtures, the safety suite and the report generator
 * all resolve the SAME literal instead of each carrying a third copy
 * that can drift away from the domain the renderer classifies against.
 */
export const DEFAULT_SITE_ORIGIN = 'https://rebuildup.dev';

/**
 * Tooltip for a refused link. The href itself stays in
 * `data-blocked-href` (React escapes it), so the tooltip only names
 * the reason and never repeats an attacker-controlled URL where a
 * browser might render it as a link.
 */
const BLOCKED_LINK_TITLE =
	'This link was refused by the Markdown renderer. Its target is shown as inert text, not as a clickable URL.';

/**
 * Refused-link styling. Deliberately NOT anchor-like: no colour that
 * reads as "clickable", an underline that carries a reason rather
 * than an affordance, and `textDecoration: none` on hover so the
 * cursor never promises navigation that does not exist.
 */
const BLOCKED_LINK_STYLE = {
	display: 'inline',
	fontFamily: 'sans',
	color: 'text.muted',
	textDecorationLine: 'none',
	backgroundColor: 'bg.subtle',
	borderRadius: '2px',
	paddingInline: '1',
} as const;

const BLOCKED_LINK_NOTE_STYLE = {
	fontFamily: 'mono',
	fontSize: 'xs',
	letterSpacing: '0.04em',
	color: 'text.muted',
} as const;

/**
 * Body-link styling (Issue #887).
 *
 * The Panda reset neutralises every anchor (`a { color: inherit;
 * text-decoration: inherit }`), so a rendered link that carries no
 * class of its own reads exactly like the sentence around it — the
 * cursor is its only cue. `text.accent` is INK under the monochrome
 * system, so the affordance has to be structural: a permanent
 * underline set off the baseline, thicker on hover, and the standard
 * focus ring. This is the same recipe the platform's other accent
 * links use (`src/projects/RichText.tsx`).
 */
const LINK_CLASS_NAME = css(linkAccent);

export function PortfolioMarkdown({
	source,
	siteOrigin = DEFAULT_SITE_ORIGIN,
}: PortfolioMarkdownProps): ReactNode {
	if (!source || source.trim() === '') return null;
	const blocks = parseMarkdown(source);
	const ctx = { siteOrigin };
	return <Stack gap="6">{blocks.map((block, idx) => renderBlock(block, ctx, `md-${idx}`))}</Stack>;
}

/**
 * Walk an inline AST and produce a ReactNode tree.
 *
 * This is the only JSX-rendering surface for the Markdown AST.
 * Every other block / inline wrapper eventually calls into this
 * function — keeping the link-classification policy (external vs
 * internal, javascript-stripping) in one place.
 */
export function renderInline(
	nodes: readonly MarkdownInline[],
	ctx: MarkdownLinkContext,
	keyPrefix: string,
): ReactNode {
	return nodes.map((node, idx) => renderInlineNode(node, ctx, `${keyPrefix}-${idx}`));
}

function renderInlineNode(node: MarkdownInline, ctx: MarkdownLinkContext, key: string): ReactNode {
	switch (node.kind) {
		case 'text':
			return <span key={key}>{node.value}</span>;
		case 'code':
			return (
				<code key={key} className="portfolio-md-code-inline">
					{node.value}
				</code>
			);
		case 'strong':
			return <strong key={key}>{renderInline(node.children, ctx, key)}</strong>;
		case 'em':
			return <em key={key}>{renderInline(node.children, ctx, key)}</em>;
		case 'link': {
			const verdict = classifyHref(node.href, ctx.siteOrigin);
			if (verdict.outcome === 'blocked') {
				return (
					<span
						key={key}
						className={`${BLOCKED_LINK_CLASS} ${css(BLOCKED_LINK_STYLE)}`}
						data-blocked-reason={verdict.reason}
						data-blocked-href={verdict.raw}
						title={BLOCKED_LINK_TITLE}
					>
						<span aria-hidden="true">⛔ </span>
						{renderInline(node.children, ctx, key)}
						<span className={css(BLOCKED_LINK_NOTE_STYLE)}>
							{` — blocked link (${verdict.reason})`}
						</span>
					</span>
				);
			}
			const destination = reviewedDestination(verdict.href);
			if (destination) return <ReviewedDestination key={key} destination={destination} />;
			return (
				<PublicLink
					key={key}
					href={verdict.href}
					target={verdict.target}
					rel={verdict.rel === '' ? undefined : verdict.rel}
					className={LINK_CLASS_NAME}
				>
					{renderInline(node.children, ctx, key)}
				</PublicLink>
			);
		}
	}
}

function renderBlock(
	block: ReturnType<typeof parseMarkdown>[number],
	ctx: { siteOrigin: string },
	key: string,
): ReactNode {
	switch (block.kind) {
		case 'heading': {
			const klass = headingClass(block.level);
			const children = renderInline(block.children, ctx, key);
			if (block.level === 1)
				return (
					<h3 className={klass} key={key}>
						{children}
					</h3>
				);
			if (block.level === 2)
				return (
					<h4 className={klass} key={key}>
						{children}
					</h4>
				);
			return (
				<h5 className={klass} key={key}>
					{children}
				</h5>
			);
		}
		case 'paragraph':
			return (
				<p
					key={key}
					className={css({
						margin: '0',
						fontFamily: 'sans',
						fontSize: 'md',
						color: 'text.default',
						lineHeight: '1.7',
						maxWidth: '640px',
					})}
				>
					{renderInline(block.children, ctx, key)}
				</p>
			);
		case 'list': {
			const Tag = block.ordered ? 'ol' : 'ul';
			return (
				<Tag
					key={key}
					className={css({
						margin: '0',
						paddingInlineStart: '6',
						fontFamily: 'sans',
						fontSize: 'md',
						color: 'text.default',
						lineHeight: '1.7',
						display: 'flex',
						flexDirection: 'column',
						gap: '2',
						maxWidth: '640px',
					})}
				>
					{block.items.map((item, _idx) => {
						const itemKey = `${key}-${inlineTextHash(item)}`;
						return <li key={itemKey}>{renderInline(item, ctx, itemKey)}</li>;
					})}
				</Tag>
			);
		}
		case 'code':
			// Issue #407: the fenced block renders through the editorial
			// `CodeBlock`, which keeps the horizontal scroll inside the
			// component (WCAG 2.2 SC 1.4.10 Reflow) and exposes it as a
			// focusable region so arrow keys can scroll it (SC 2.1.1
			// Keyboard). A raw `<pre>` here could only be scrolled with a
			// pointer.
			//
			// No `label`: this renderer must publish no text the article
			// did not contain (`markdown.safety.test.tsx`), so the region
			// is named by the author's own fence token when they declared
			// one. A per-block author-supplied caption is a schema
			// decision, recorded as an open item on the Issue #407 PR.
			return <CodeBlock key={key} language={block.lang || undefined} code={block.value} />;
		case 'blockquote':
			return (
				<blockquote
					key={key}
					className={css({
						margin: '0',
						paddingInlineStart: '4',
						borderInlineStart: '2px solid {colors.border.subtle}',
						color: 'text.muted',
						maxWidth: '640px',
					})}
				>
					{renderInline(block.children, ctx, key)}
				</blockquote>
			);
		case 'hr':
			return (
				<hr
					key={key}
					className={css({
						border: 'none',
						borderBlockStartWidth: '1px',
						borderBlockStartColor: 'border.subtle',
						borderBlockStartStyle: 'solid',
						maxWidth: '640px',
					})}
				/>
			);
	}
}

/**
 * Stable hash for a list of inline nodes. Used as the React key
 * for `<li>` items in lists — items are static text fragments
 * within a single Markdown source, so a content-derived key is
 * sufficient and avoids the `noArrayIndexKey` lint.
 */
function inlineTextHash(nodes: readonly MarkdownInline[]): string {
	const parts: string[] = [];
	for (const node of nodes) collectText(node, parts);
	return parts.join('|').slice(0, 64);
}

function collectText(node: MarkdownInline, parts: string[]): void {
	switch (node.kind) {
		case 'text':
		case 'code':
			parts.push(node.value);
			return;
		case 'strong':
		case 'em':
		case 'link':
			for (const c of node.children) collectText(c, parts);
			return;
	}
}

/**
 * Issue #1618 — the Markdown body's heading faces contract to the
 * Home-basis set. These headings render as the ARTICLE's `h3`–`h5`
 * (the page reserves `h1`/`h2` for the work title and its own
 * sections), so they are body sub-headings, not display faces: the
 * ladder rides the existing tokens only — `lg` (18px) / 700 →
 * `md` (16px) / 700 → `md` (16px) / 600 — with the negative tracking
 * of the old display gesture dropped. The pre-#1618 faces (`2xl` 32px
 * / `xl` 24px repeated for every body heading) out-shouted the page's
 * own section rhythm.
 */
export function headingClass(level: 1 | 2 | 3): string {
	if (level === 1) {
		return css({
			margin: '0',
			fontFamily: 'heading',
			fontSize: 'lg',
			fontWeight: '700',
			color: 'text.default',
			lineHeight: '1.4',
		});
	}
	if (level === 2) {
		return css({
			margin: '0',
			fontFamily: 'heading',
			fontSize: 'md',
			fontWeight: '700',
			color: 'text.default',
			lineHeight: '1.4',
		});
	}
	return css({
		margin: '0',
		fontFamily: 'heading',
		fontSize: 'md',
		fontWeight: '600',
		color: 'text.default',
		lineHeight: '1.4',
	});
}
