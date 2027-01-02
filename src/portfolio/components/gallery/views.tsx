import { Link } from '@tanstack/react-router';
import { type RefObject, useEffect, useRef, useState } from 'react';
import { css, cx } from '../../../../styled-system/css';
import { Button } from '../../../editorial/primitives/controls/Button.tsx';
import { ControlLink } from '../../../editorial/primitives/controls/ControlLink.tsx';
import {
	CATALOGUE_EXHIBIT_GRID,
	CATALOGUE_HUB_GRID,
	CATALOGUE_INDEX_GRID,
	CATALOGUE_WATCH_GRID,
	Cluster,
	PAGE_CANVAS_GRID,
	Stack,
	listResetClassName,
} from '../../../editorial/primitives/layout/Flow.tsx';
import { MaterialSymbol } from '../../../editorial/primitives/media/Symbol.tsx';
import {
	ARROW_BACK_PATH,
	ARROW_FORWARD_PATH,
} from '../../../editorial/primitives/media/materialSymbolPaths.ts';
import {
	bodySansMd,
	controlMotionClass,
	eyebrowMonoXs,
	focusRing,
	noteSansSm,
	pageTitle,
} from '../../../editorial/primitives/type/shared-styles.ts';
import {
	articleReadme,
	articleRepo,
	reviewedDestination,
	workIntroduction,
	workPurpose,
	workTechnologies,
} from '../../data/exhibit.ts';
import {
	PORTFOLIO_FACETS,
	type PortfolioFacet,
	type PortfolioLink,
	type PortfolioProject,
} from '../../data/schema.ts';
import { FACET_LABEL_JA, LINK_LABEL } from '../../data/vocabulary.ts';
import { selectPortfolioVideo } from '../../media/facade.ts';
import { PortfolioMediaFigure } from '../lists/Media.tsx';
import {
	PORTFOLIO_VIEW_DEFINITIONS,
	type PortfolioSearch,
	type PortfolioView,
	viewDefinition,
} from './contract.ts';

function CatalogueTitle() {
	return (
		<h1 tabIndex={-1} id="portfolio-heading" lang="ja" className={css(pageTitle, { margin: '0' })}>
			制作物
		</h1>
	);
}

export function CatalogueRetry({
	view,
	retry,
}: { view: PortfolioView; retry: () => Promise<void> }) {
	const [pending, setPending] = useState(false);
	return (
		<div className={css(PAGE_CANVAS_GRID, { paddingBlock: '8', rowGap: '4' })}>
			<CatalogueTitle />
			<p role="alert" className={css(bodySansMd, { margin: '0' })}>
				{pending
					? '作品一覧を読み込んでいます。'
					: `「${viewDefinition(view).labelJa}」の作品一覧を読み込めませんでした。`}
			</p>
			<Cluster gap="3">
				<Button
					aria-disabled={pending}
					onClick={async () => {
						if (pending) return;
						setPending(true);
						try {
							await retry();
						} finally {
							setPending(false);
						}
					}}
				>
					再試行する
				</Button>
				<ControlLink href="/">ホームへ戻る</ControlLink>
			</Cluster>
		</div>
	);
}

function coverOf(project: PortfolioProject) {
	return (
		project.media.find((media) => media.isCover && media.url) ??
		project.media.find((media) => media.url) ??
		null
	);
}
function yearOf(project: PortfolioProject): string | null {
	if (!Number.isFinite(project.periodStart) || project.periodStart <= 0) return null;
	return String(new Date(project.periodStart).getUTCFullYear());
}
function kindWords(project: PortfolioProject): string {
	const words = project.facets.map((facet) => FACET_LABEL_JA[facet]);
	return [...new Set(words)].join(' · ');
}
/** Old records also use "other" for published sites and storefronts. */
function destination(link: PortfolioLink): string | null {
	let url: URL;
	try {
		url = new URL(link.url);
	} catch {
		return null;
	}
	if (url.protocol !== 'https:' || url.username || url.password) return null;
	if (url.hostname === '361do.booth.pm' && /^\/items\/\d+\/?$/.test(url.pathname))
		return 'BOOTH の商品';
	if (url.href === 'https://rebuildup.github.io/') return '公開サイト（API キーが必要）';
	if (url.hostname === 'github.com' && url.pathname.includes('/releases')) return 'リリース';
	if (link.kind === 'repo')
		return url.hostname === 'github.com' ? 'ソースコード（GitHub）' : link.label || LINK_LABEL.repo;
	if (
		[
			'https://rebuildup.dev/',
			'https://ido-bata.github.io/',
			'https://www2.ube-k.ac.jp/fes2025/',
		].includes(url.href)
	)
		return '公開サイト';
	if (link.kind === 'release' || link.kind === 'shop') return link.label || LINK_LABEL[link.kind];
	return null;
}

function rowLinks(project: PortfolioProject) {
	const seen = new Set<string>();
	const readme = articleReadme(project);
	const result = project.links.flatMap((link) => {
		if (link.url === readme) return [];
		const reviewed = reviewedDestination(link.url);
		if (reviewed?.notice) return [];
		const label = reviewed?.label ?? destination(link);
		if (!label) return [];
		const target = { url: reviewed?.url ?? link.url, label };
		if (seen.has(target.url)) return [];
		seen.add(target.url);
		return [target];
	});
	if (readme && !seen.has(readme) && !reviewedDestination(readme)?.notice)
		result.unshift({ label: 'README（機能・利用方法）', url: readme });
	const repo = articleRepo(project);
	if (repo && !seen.has(repo)) result.push({ label: 'ソースコード（GitHub）', url: repo });
	return result;
}

const choice = css({
	display: 'flex',
	justifyContent: 'center',
	alignItems: 'center',
	gap: '1',
	minHeight: '11',
	color: 'text.default',
	textDecoration: 'none',
	borderRadius: 'md',
	fontWeight: '600',
	fontSize: 'sm',
	_focusVisible: focusRing,
	_hover: { backgroundColor: 'bg.subtle' },
	'&[aria-current="page"]': { backgroundColor: 'bg.inverse', color: 'text.inverse' },
	'&[aria-disabled="true"]': {
		color: 'text.disabled',
		backgroundColor: 'transparent',
		cursor: 'default',
	},
});

export function ViewEntries({
	active,
	counts,
	partial,
}: { active: PortfolioView; counts: ReadonlyMap<PortfolioView, number>; partial: boolean }) {
	return (
		<nav aria-label="見方 / Views" className={css({ containerType: 'inline-size' })}>
			<ul className={cx(listResetClassName, css(CATALOGUE_HUB_GRID))}>
				{PORTFOLIO_VIEW_DEFINITIONS.map(({ view, labelJa, labelEn }) => (
					<li key={view}>
						<Link
							to="/portfolio"
							search={(previous) => ({
								...previous,
								view: view === 'all' ? undefined : view,
								page: undefined,
							})}
							activeOptions={{ exact: true, includeSearch: true }}
							aria-current={view === active ? 'page' : undefined}
							aria-label={`${labelJa} ${counts.get(view) ?? 0} 件${partial ? '（取得済みの範囲）' : ''} / ${labelEn}`}
							className={cx(
								controlMotionClass,
								choice,
								css({
									flexDirection: { base: 'column', md: 'row' },
									gap: { base: '0', md: '2' },
									paddingBlock: '1.5',
								}),
							)}
						>
							<span>{labelJa}</span>
							<span className={css({ fontSize: 'xs', fontFamily: 'mono', fontWeight: '500' })}>
								{counts.get(view) ?? 0}
							</span>
						</Link>
					</li>
				))}
			</ul>
		</nav>
	);
}

export function ViewHeading({
	search,
	activeFacets,
	onQuery,
}: {
	search: PortfolioSearch;
	activeFacets: readonly PortfolioFacet[];
	onQuery: (query: string | undefined) => void;
}) {
	const filtered = activeFacets.length > 0 || Boolean(search.q);
	return (
		<Stack as="header" gap="2" className={css({ minWidth: '0' })}>
			<div
				className={css({
					display: 'flex',
					gap: '3',
					alignItems: 'center',
					justifyContent: 'space-between',
					flexWrap: 'wrap',
				})}
			>
				<CatalogueTitle />
				<form
					action="/portfolio"
					method="get"
					aria-label="制作物を検索"
					className={css({
						display: 'flex',
						alignItems: 'stretch',
						gap: '1',
						minWidth: '0',
						flex: '1 1 12rem',
						maxWidth: 'sm',
					})}
					onSubmit={(event) => {
						event.preventDefault();
						const value = new FormData(event.currentTarget).get('q');
						onQuery(typeof value === 'string' ? value.trim() || undefined : undefined);
					}}
				>
					{search.view ? <input type="hidden" name="view" value={search.view} /> : null}
					{search.facets ? <input type="hidden" name="facets" value={search.facets} /> : null}
					<input
						key={search.q ?? ''}
						name="q"
						type="search"
						size={1}
						aria-label="作品名"
						placeholder="作品名"
						defaultValue={search.q || undefined}
						className={css(bodySansMd, {
							minWidth: '0',
							flex: '1',
							backgroundColor: 'bg.surface',
							color: 'text.default',
							border: '1px solid {colors.border.strong}',
							borderRadius: 'md',
							paddingInline: '3',
							_focusVisible: focusRing,
						})}
					/>
					<Button type="submit" size="sm" variant="secondary" className={css({ flexShrink: '0' })}>
						検索
					</Button>
				</form>
			</div>
			<div
				className={css(noteSansSm, {
					display: 'flex',
					flexWrap: 'wrap',
					columnGap: '4',
					alignItems: 'baseline',
				})}
			>
				<details>
					<summary
						className={css({
							cursor: 'pointer',
							color: 'text.default',
							paddingBlock: '1',
							_focusVisible: focusRing,
						})}
					>
						{activeFacets.length
							? `絞り込み: ${activeFacets.map((f) => FACET_LABEL_JA[f]).join(' / ')}`
							: '種類を複数選ぶ'}
					</summary>
					<div
						className={css({ display: 'flex', gap: '2', flexWrap: 'wrap', paddingBlockStart: '1' })}
					>
						{PORTFOLIO_FACETS.map((f) => {
							const checked = activeFacets.includes(f);
							const selection = checked
								? activeFacets.filter((existing) => existing !== f)
								: [...activeFacets, f];
							return (
								<Link
									key={f}
									to="/portfolio"
									activeOptions={{ exact: true, includeSearch: true }}
									resetScroll={false}
									search={{ ...search, facets: selection.join(',') || undefined, page: undefined }}
									className={cx(
										controlMotionClass,
										choice,
										css({ paddingInline: '2', border: '1px solid {colors.border.subtle}' }),
									)}
									aria-label={`${FACET_LABEL_JA[f]}を${checked ? '外す' : '追加'}`}
								>
									{checked ? '✓ ' : ''}
									{FACET_LABEL_JA[f]}
								</Link>
							);
						})}
					</div>
				</details>
				{filtered ? (
					<span data-portfolio-filter="" className={css({ overflowWrap: 'anywhere' })}>
						<Link
							to="/portfolio"
							activeOptions={{ exact: true, includeSearch: true }}
							search={{ view: search.view }}
							className={css({
								textDecoration: 'underline',
								color: 'text.accent',
								_focusVisible: focusRing,
							})}
						>
							{search.view && search.view !== 'all'
								? `${viewDefinition(search.view).labelJa}の全作品を表示`
								: '条件を解除'}
						</Link>
					</span>
				) : null}
			</div>
		</Stack>
	);
}

export function ViewEmpty({
	view,
	partial,
	filtered,
}: { view: PortfolioView; partial: boolean; filtered: boolean }) {
	return (
		<p className={css(bodySansMd, { margin: '0' })} data-portfolio-empty={view}>
			{partial
				? '読み込んだ範囲に該当する作品はありません。'
				: filtered
					? '条件に合う作品がありません。'
					: 'この見方に該当する作品はまだありません。'}
			{view !== 'all' ? (
				<Link
					to="/portfolio"
					activeOptions={{ exact: true, includeSearch: true }}
					search={{}}
					className={css({
						display: 'inline-block',
						marginInlineStart: '3',
						textDecoration: 'underline',
						color: 'text.accent',
						_focusVisible: focusRing,
					})}
				>
					すべての作品に戻る
				</Link>
			) : null}
		</p>
	);
}

function Entry({
	project,
	view,
	index,
}: { project: PortfolioProject; view: 'all' | 'video'; index: number }) {
	const cover = coverOf(project);
	const summary = workIntroduction(project);
	const context = view === 'all' ? workPurpose(project) : undefined;
	const video = view === 'video' && selectPortfolioVideo(project.links);
	return (
		<ControlLink
			href={`/portfolio/${project.slug}`}
			className={cx(
				!cover &&
					css({
						backgroundColor: 'bg.surface',
						borderRadius: 'sm',
						padding: '3',
					}),
				css({
					display: 'grid',
					gap: '1.5',
					color: 'text.default',
					overflowWrap: 'anywhere',
					textDecoration: 'none',
				}),
			)}
		>
			{cover ? (
				<PortfolioMediaFigure
					media={cover}
					loading={index === 0 ? 'eager' : 'lazy'}
					deferOffscreen={index >= (view === 'all' ? 8 : 4)}
					frameAspectRatio="16 / 9"
					withCaption={false}
					className={css({ borderRadius: 'sm', overflow: 'hidden' })}
				/>
			) : null}
			<span className={css({ display: 'grid', gap: '0.5', minWidth: '0' })}>
				<span
					className={css(bodySansMd, {
						fontWeight: '600',
						lineHeight: '1.4',
						textWrap: 'balance',
						wordBreak: 'normal',
						overflowWrap: 'anywhere',
					})}
				>
					{project.title}
				</span>
				<span className={css(noteSansSm)}>
					{[kindWords(project), context ?? yearOf(project)].filter(Boolean).join(' · ')}
				</span>
			</span>
			{!cover && summary && summary !== project.title ? (
				<span className={css(noteSansSm, { lineClamp: '3', color: 'text.default' })}>
					{summary}
				</span>
			) : null}
			{video ? (
				<span className={css(noteSansSm, { color: 'text.accent', textDecoration: 'underline' })}>
					動画と詳細
				</span>
			) : null}
		</ControlLink>
	);
}

interface DesignImageControls {
	activeImage?: string;
	onOpenImage?: (slug: string) => void;
	onCloseImage?: () => void;
}

function DesignWork({
	project,
	index,
	activeImage,
	onOpenImage,
	onCloseImage,
}: { project: PortfolioProject; index: number } & DesignImageControls) {
	const cover = coverOf(project);
	const summary = workIntroduction(project);
	const anchor = useRef<HTMLAnchorElement>(null);
	const openedFromAnchor = useRef(false);
	const active = activeImage === `image-${project.slug}`;
	useEffect(() => {
		if (!active) openedFromAnchor.current = false;
	}, [active]);
	return (
		<div
			className={css({
				display: 'grid',
				gap: '1.5',
				minWidth: '0',
				overflowWrap: 'anywhere',
			})}
		>
			{cover?.url ? (
				<a
					ref={anchor}
					href={cover.url}
					aria-label={`${project.title}を拡大`}
					onClick={(event) => {
						if (
							!onOpenImage ||
							event.defaultPrevented ||
							event.button !== 0 ||
							event.metaKey ||
							event.ctrlKey ||
							event.shiftKey ||
							event.altKey
						)
							return;
						event.preventDefault();
						openedFromAnchor.current = true;
						onOpenImage(project.slug);
					}}
					className={css({ display: 'block', _focusVisible: focusRing })}
				>
					<PortfolioMediaFigure
						media={cover}
						loading={index === 0 ? 'eager' : 'lazy'}
						withCaption={false}
						className={css({ borderRadius: 'sm', overflow: 'hidden' })}
					/>
				</a>
			) : null}
			{active && cover?.url ? (
				<DesignImageDialog
					project={project}
					cover={cover}
					url={cover.url}
					anchor={anchor}
					openedFromAnchor={openedFromAnchor.current}
					onClose={onCloseImage}
				/>
			) : null}
			<span className={css({ display: 'grid', gap: '0.5', minWidth: '0' })}>
				<ControlLink
					href={`/portfolio/${project.slug}`}
					className={css(bodySansMd, { fontWeight: '600', lineHeight: '1.4' })}
				>
					{project.title}
				</ControlLink>
				<span className={css(noteSansSm)}>
					{[kindWords(project), yearOf(project)].filter(Boolean).join(' · ')}
				</span>
			</span>
			{!cover && summary && summary !== project.title ? (
				<span className={css(noteSansSm, { lineClamp: '3', color: 'text.default' })}>
					{summary}
				</span>
			) : null}
		</div>
	);
}

function DesignImageDialog({
	project,
	cover,
	url,
	anchor,
	openedFromAnchor,
	onClose,
}: {
	project: PortfolioProject;
	cover: NonNullable<ReturnType<typeof coverOf>>;
	url: string;
	anchor: RefObject<HTMLAnchorElement | null>;
	openedFromAnchor: boolean;
	onClose?: () => void;
}) {
	const dialog = useRef<HTMLDialogElement>(null);
	const [failed, setFailed] = useState(false);
	useEffect(() => {
		const element = dialog.current;
		if (!element) return;
		element.showModal();
		return () => {
			if (element.open) element.close();
			const target = anchor.current;
			if (!target?.isConnected) return;
			target.focus({ preventScroll: true });
			if (!openedFromAnchor) {
				const rect = target.getBoundingClientRect();
				if (rect.bottom <= 0 || rect.top >= window.innerHeight)
					target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
			}
		};
	}, [anchor, openedFromAnchor]);
	return (
		<dialog
			ref={dialog}
			aria-label={project.title}
			onCancel={(event) => {
				event.preventDefault();
				onClose?.();
			}}
			className={css({
				margin: 'auto',
				maxWidth: 'calc(100% - 24px)',
				maxHeight: '95dvh',
				padding: '4',
				borderWidth: '1px',
				borderStyle: 'solid',
				borderColor: 'border.subtle',
				borderRadius: 'md',
				backgroundColor: 'bg.surface',
				color: 'text.default',
				'&::backdrop': { backgroundColor: 'bg.scrim' },
			})}
		>
			<Stack gap="3">
				<Cluster gap="3">
					<Button type="button" variant="secondary" size="sm" onClick={onClose}>
						閉じる
					</Button>
					<ControlLink href={url}>原寸で開く</ControlLink>
					<ControlLink href={`/portfolio/${project.slug}`}>作品の詳細</ControlLink>
				</Cluster>
				{failed ? (
					<p role="alert">画像を表示できませんでした。</p>
				) : (
					<img
						ref={(image) => {
							if (image?.complete && !image.naturalWidth) setFailed(true);
						}}
						src={url}
						alt={cover.alt ?? project.title}
						width={cover.width ?? undefined}
						height={cover.height ?? undefined}
						onError={() => setFailed(true)}
						className={css({
							display: 'block',
							width: 'auto',
							height: 'auto',
							maxWidth: '100%',
							maxHeight: '75dvh',
							objectFit: 'contain',
						})}
					/>
				)}
			</Stack>
		</dialog>
	);
}

export function AllGallery({ projects }: { projects: readonly PortfolioProject[] }) {
	return (
		<ul
			data-portfolio-view="all"
			className={cx(
				listResetClassName,
				css(CATALOGUE_INDEX_GRID, { rowGap: { base: '4', md: '6' } }),
			)}
		>
			{projects.map((project, index) => (
				<li key={project.id} className={css({ minWidth: '0' })}>
					<Entry project={project} index={index} view="all" />
				</li>
			))}
		</ul>
	);
}

export function VideoGallery({ projects }: { projects: readonly PortfolioProject[] }) {
	return (
		<ul data-portfolio-view="video" className={cx(listResetClassName, css(CATALOGUE_WATCH_GRID))}>
			{projects.map((project, index) => (
				<li key={project.id} className={css({ minWidth: '0' })}>
					<Entry project={project} index={index} view="video" />
				</li>
			))}
		</ul>
	);
}

export function DesignGallery({
	projects,
	activeImage,
	onOpenImage,
	onCloseImage,
}: { projects: readonly PortfolioProject[] } & DesignImageControls) {
	return (
		<ul
			data-portfolio-view="design"
			className={cx(
				listResetClassName,
				css({
					columns: { base: '1', md: '2', lg: '3' },
					columnGap: { base: '3', md: '4' },
				}),
			)}
		>
			{projects.map((project, index) => (
				<li
					key={project.id}
					className={css({
						breakInside: 'avoid',
						marginBlockEnd: { base: '4', md: '5' },
						minWidth: '0',
					})}
				>
					<DesignWork
						project={project}
						index={index}
						activeImage={activeImage}
						onOpenImage={onOpenImage}
						onCloseImage={onCloseImage}
					/>
				</li>
			))}
		</ul>
	);
}

const pageFace = cx(controlMotionClass, choice, css({ minWidth: '10', paddingInline: '1' }));

export function Pager({ page, pageCount }: { page: number; pageCount: number }) {
	if (pageCount <= 1) return null;
	const start = Math.max(1, Math.min(page - 1, pageCount - 2));
	const pages = Array.from({ length: Math.min(3, pageCount) }, (_, index) => index + start);
	return (
		<Cluster as="nav" aria-label="ページ / Pages" gap="1" justify="center">
			<PagerStep to={page - 1} disabled={page <= 1} label="前のページ" path={ARROW_BACK_PATH} />
			{pages.map((value) => (
				<Link
					key={value}
					to="/portfolio"
					search={(previous) => ({ ...previous, page: value === 1 ? undefined : value })}
					activeOptions={{ exact: true, includeSearch: true }}
					aria-current={value === page ? 'page' : undefined}
					aria-label={`${value} ページ目（全 ${pageCount} ページ）`}
					className={pageFace}
				>
					{value}
				</Link>
			))}
			<PagerStep
				to={page + 1}
				disabled={page >= pageCount}
				label="次のページ"
				path={ARROW_FORWARD_PATH}
			/>
		</Cluster>
	);
}

function PagerStep({
	to,
	disabled,
	label,
	path,
}: { to: number; disabled: boolean; label: string; path: string }) {
	const face = <MaterialSymbol d={path} size={20} />;
	if (disabled)
		return (
			<button type="button" disabled aria-disabled="true" aria-label={label} className={pageFace}>
				{face}
			</button>
		);
	return (
		<Link
			to="/portfolio"
			search={(previous) => ({ ...previous, page: to === 1 ? undefined : to })}
			activeOptions={{ exact: true, includeSearch: true }}
			aria-label={label}
			className={pageFace}
		>
			{face}
		</Link>
	);
}
export function DevelopGallery({ projects }: { projects: readonly PortfolioProject[] }) {
	return (
		<Stack
			as="ul"
			data-portfolio-view="development"
			gap={{ base: '6', md: '10' }}
			className={listResetClassName}
		>
			{projects.map((project, index) => (
				<li key={project.id} className={css({ minWidth: '0' })}>
					<DevelopRow project={project} index={index} />
				</li>
			))}
		</Stack>
	);
}
function DevelopRow({ project, index }: { project: PortfolioProject; index: number }) {
	const reversed = index % 2 === 1;
	const links = rowLinks(project);
	const technologies = workTechnologies(project);
	const cover = coverOf(project);
	return (
		<article
			className={css(CATALOGUE_EXHIBIT_GRID, {
				columnGap: { base: '0', lg: '6' },
				rowGap: { base: '4', lg: '0' },
				alignItems: 'center',
			})}
		>
			{cover ? (
				<ControlLink
					href={`/portfolio/${project.slug}`}
					aria-label={`${project.title}の詳細`}
					className={css({
						gridColumn: { base: 'auto', lg: 'span 7' },
						order: { base: '0', lg: reversed ? '2' : '0' },
						minWidth: '0',
					})}
				>
					<PortfolioMediaFigure
						media={cover}
						loading={index === 0 ? 'eager' : 'lazy'}
						deferOffscreen={index >= 2}
						withCaption={false}
						className={css({ borderRadius: 'md', overflow: 'hidden' })}
					/>
				</ControlLink>
			) : null}
			<div
				className={css({
					gridColumn: { base: 'auto', lg: cover ? 'span 5' : 'span 8' },
					order: { base: '1', lg: reversed ? '1' : '2' },
					minWidth: '0',
				})}
			>
				<Stack gap="2" className={css({ overflowWrap: 'anywhere' })}>
					<span className={css(eyebrowMonoXs)}>
						{[kindWords(project), yearOf(project)].filter(Boolean).join(' · ')}
					</span>
					<h2
						className={css({
							margin: '0',
							fontFamily: 'heading',
							fontSize: 'xl',
							fontWeight: '700',
							letterSpacing: '-0.01em',
						})}
					>
						<ControlLink
							href={`/portfolio/${project.slug}`}
							className={css({ color: 'text.default', textDecoration: 'none' })}
						>
							{project.title}
						</ControlLink>
					</h2>
					{links.length > 0 ? (
						<Cluster as="ul" gap="3" className={listResetClassName}>
							{links.map((link) => (
								<li key={link.url}>
									<a
										href={link.url}
										target="_blank"
										rel="noopener noreferrer"
										className={css(noteSansSm, {
											color: 'text.accent',
											textDecoration: 'underline',
											textUnderlineOffset: '0.18em',
											_focusVisible: focusRing,
											display: 'inline-flex',
											alignItems: 'center',
											minHeight: '10',
										})}
									>
										{link.label}
									</a>
								</li>
							))}
						</Cluster>
					) : null}
					<p className={css(bodySansMd, { margin: '0', color: 'text.muted' })}>
						{workIntroduction(project)}
					</p>
					{technologies.length > 0 ? (
						<p className={css(noteSansSm, { margin: '0' })}>
							制作時の技術　{technologies.join(' / ')}
						</p>
					) : null}
				</Stack>
			</div>
		</article>
	);
}
