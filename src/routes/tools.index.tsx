import { createFileRoute } from '@tanstack/react-router';
import { css, cx } from '../../styled-system/css';
import { breadcrumbsChrome } from '../editorial/menu/Breadcrumbs.styles.ts';
import { BreadcrumbJsonLd, Breadcrumbs } from '../editorial/menu/Breadcrumbs.tsx';
import { PageClosing } from '../editorial/primitives/blocks/PageClosing.tsx';
import { PageSection } from '../editorial/primitives/blocks/scaffold/PageSection.tsx';
import { ControlLink } from '../editorial/primitives/controls/ControlLink.tsx';
import { Panel } from '../editorial/primitives/feedback/Panel.tsx';
import { Stack, listResetClassName } from '../editorial/primitives/layout/Flow.tsx';
import { Grid } from '../editorial/primitives/layout/Grid.tsx';
import { MaterialSymbol } from '../editorial/primitives/media/Symbol.tsx';
import {
	EDIT_NOTE_PATH,
	EXTENSION_PATH,
	MAIL_PATH,
} from '../editorial/primitives/media/materialSymbolNavPaths.ts';
import {
	CALCULATE_PATH,
	CODE_PATH,
	FUNCTIONS_PATH,
	HISTORY_EDU_PATH,
	KEYBOARD_PATH,
	MENU_BOOK_PATH,
	MIC_PATH,
	MOTION_PATH,
	MOVIE_PATH,
	PALETTE_PATH,
	QR_CODE_2_PATH,
	TEXT_FIELDS_PATH,
	TIMER_PATH,
} from '../editorial/primitives/media/materialSymbolToolPaths.ts';
import { cardTitleClassName } from '../editorial/primitives/type/card-title.ts';
import { noteSansSm, sizeTitle } from '../editorial/primitives/type/shared-styles.ts';
import { loadPageReactions } from '../home/public.ts';
import { PageReactions } from '../home/reactions/widget.tsx';
import { listToolIndexEntries } from '../tools/public.ts';
import type { ToolIndexEntry } from '../tools/public.ts';

const description = '文字数や行数、UTF-8のバイト数を確認できます。';

export const TOOLS_INDEX_REACTIONS_TARGET = 'tools-index';

export const Route = createFileRoute('/tools/')({
	loader: async () => {
		// Issue #1005: the manifest read lives behind the server
		// boundary (`src/tools/public.ts`) — the client bundle and the
		// hydration payload only ever see `ToolIndexEntry` card fields.
		const { available } = await listToolIndexEntries();
		const reactions = loadPageReactions(TOOLS_INDEX_REACTIONS_TARGET);
		return { available, reactions };
	},
	head: () => {
		const title = 'ツール / Tools — rebuildup.dev';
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

function ToolsIndexRoute() {
	const { available, reactions } = Route.useLoaderData();
	return (
		<>
			<Breadcrumbs className={breadcrumbsChrome} />
			<BreadcrumbJsonLd />
			<main id="main">
				<PageSection
					labelledBy="tools-hero-title"
					containerVariant={available.length === 1 ? 'default' : 'wide'}
					data-section="tools"
					rhythm="hero"
				>
					<Stack gap={{ base: '6', md: '10' }}>
						<Stack gap="2">
							<h1
								id="tools-hero-title"
								className={css(sizeTitle, {
									fontFamily: 'heading',
									fontWeight: '700',
									lineHeight: '1.25',
									color: 'text.default',
									margin: '0',
								})}
							>
								ツール
							</h1>
						</Stack>
						<Grid
							as="ul"
							columns={available.length === 1 ? 1 : 2}
							gap="3"
							className={listResetClassName}
						>
							{available.map((tool) => (
								<ToolTile key={tool.slug} tool={tool} single={available.length === 1} />
							))}
						</Grid>
					</Stack>
				</PageSection>
				<PageClosing
					reactions={<PageReactions target={TOOLS_INDEX_REACTIONS_TARGET} data={reactions} />}
				/>
			</main>
		</>
	);
}

const tileTitle = cx(cardTitleClassName, css({ overflowWrap: 'anywhere' }));
const tilePurpose = css(noteSansSm, { overflowWrap: 'anywhere' });
const tileNote = css(noteSansSm, {
	overflowWrap: 'anywhere',
	fontSize: 'xs',
	color: 'text.muted',
});

/**
 * The tile answers "what is this for" before the visitor opens the
 * Tool. Sentences after the first carry caveats and operation notes
 * (re-selecting a file, smartphone dragging, reload behaviour) that
 * only matter once the Tool is running, so they render as a
 * subordinate note line instead of competing with the purpose line.
 * Everything stays inside the card link: the startup-provider and
 * permission sentences are pre-open information (Issue #1560 review).
 */
function splitToolDescription(description: string): {
	purpose: string;
	notes: string | null;
} {
	const end = description.indexOf('。');
	if (end === -1 || end === description.length - 1) {
		return { purpose: description, notes: null };
	}
	const notes = description.slice(end + 1).trim();
	return { purpose: description.slice(0, end + 1), notes: notes === '' ? null : notes };
}

function ToolTile({ tool, single }: { tool: ToolIndexEntry; single: boolean }) {
	const icon = TOOL_ICONS[tool.slug] ?? FALLBACK_TOOL_ICON;
	const { purpose, notes } =
		tool.slug === 'text-counter'
			? { purpose: '文字数とバイト数を数える', notes: null }
			: splitToolDescription(tool.description_ja);
	return (
		<li data-tool-slug={tool.slug} className={css({ minWidth: '0' })}>
			<ControlLink
				href={`/tools/${tool.slug}`}
				className={css({
					display: 'block',
					height: '100%',
					borderRadius: 'lg',
					textDecoration: 'none',
					color: 'text.default',
					_hover: { '& [data-tool-title]': { textDecoration: 'underline' } },
				})}
			>
				<Panel variant="surface" frame radius="lg" padding="4" className={css({ height: '100%' })}>
					<div
						className={css({
							display: 'flex',
							alignItems: { base: 'center', lg: 'start' },
							flexDirection: single ? 'row' : { base: 'row', lg: 'column' },
							gap: '3',
						})}
					>
						<span
							className={css({
								display: 'flex',
								flexShrink: '0',
								color: 'accent.category.writing',
							})}
						>
							<MaterialSymbol d={icon} size={28} />
						</span>
						<Stack gap="1" className={css({ minWidth: '0' })}>
							<span data-tool-title className={tileTitle}>
								{tool.display_name}
							</span>
							<span lang="ja" className={tilePurpose}>
								{purpose}
							</span>
							{notes ? (
								<span lang="ja" className={tileNote}>
									{notes}
								</span>
							) : null}
						</Stack>
					</div>
				</Panel>
			</ControlLink>
		</li>
	);
}
