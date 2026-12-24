import { createFileRoute } from '@tanstack/react-router';
import { css } from '../../styled-system/css';
import { SkipLink } from '../editorial/primitives/blocks/SkipLink.tsx';
import { PageSection } from '../editorial/primitives/blocks/scaffold/PageSection.tsx';
import { SectionHeading } from '../editorial/primitives/blocks/scaffold/SectionHeading.tsx';
import { Stack } from '../editorial/primitives/layout/Flow.tsx';
import {
	bodySansMd,
	eyebrowMonoSm,
	pageTitleHero,
	readingColumn,
} from '../editorial/primitives/type/shared-styles.ts';
import { ToneMatrix } from './design-system/sections/color/Matrix.tsx';
import { CjkLineBreak } from './design-system/sections/type/CjkLineBreak.tsx';
import { ImageCls } from './design-system/sections/widgets/ImageCls.tsx';
import { TableCode } from './design-system/sections/widgets/TableCode.tsx';

/**
 * `/design-system/fixtures` — the measurement surface (Issue #1321).
 *
 * The four blocks below are fixtures, not design vocabulary: each one
 * exists so a browser harness can measure a layout contract that no
 * unit test can answer.
 *
 *   - the tone × variant matrix → `tests/browser/a11y/system-tones.spec.ts`
 *     (effective-surface contrast and opacity per section ground);
 *   - the image / CLS cells → `tests/browser/image-cls.spec.ts`
 *     (reserved box, `loading=lazy`, placeholder);
 *   - table / code states → `scripts/capture-a11y/code/snippet.mjs`;
 *   - CJK line-break levels → `scripts/cjk-line/break-measure.mjs`.
 *
 * Why they live on their own route
 * --------------------------------
 * The owner's review of `/design-system` (Issue #1321) asked for the
 * public page to show only the vocabulary the shipped site builds with;
 * a specimen of a fixture is not that. They cannot move to Storybook
 * either: this repository's Storybook build emits no preview
 * `iframe.html`, so no harness can measure through it (recorded in the
 * CJK harness header). An app route the browser can open is the only
 * surface that works, and it is NOT part of the public IA:
 *
 *   - `robots: noindex` in `head()`;
 *   - absent from the sitemap (`SITEMAP_ENTRIES`) and from the public
 *     nav (`PUBLIC_NAV_ITEMS` / `PUBLIC_SHELL_ROUTES`);
 *   - absent from the publication inventory's public set: the inventory
 *     reads the sitemap, so a noindex route is out of it by construction;
 *   - linked from nowhere. The route is reached by URL, or by the
 *     harnesses that name it.
 *
 * The page is deliberately plain: a labelled `main`, one heading per
 * block, and the fixtures. No chrome beyond the shell it inherits, no
 * navigation, no calls to action — its reader is a measurement.
 */
export const Route = createFileRoute('/design-system_/fixtures')({
	head: () => ({
		meta: [
			{ charSet: 'utf-8' },
			{ name: 'viewport', content: 'width=device-width, initial-scale=1' },
			{ title: 'Design System Fixtures — rebuildup.dev' },
			{ name: 'robots', content: 'noindex, nofollow' },
			{
				name: 'description',
				content: '計測用の内部フィクスチャ面。公開ナビゲーションと sitemap には含まれません。',
			},
		],
		// No og:*: an internal measurement surface is not a share target.
		// It does publish a canonical, because the head policy requires one
		// on every route and `noindex` — not a missing canonical — is what
		// keeps it out of the index (`INDEX_EXCLUSIONS` states that).
		links: [{ rel: 'canonical', href: 'https://rebuildup.dev/design-system/fixtures' }],
	}),
	component: DesignSystemFixturesRoute,
});

function DesignSystemFixturesRoute() {
	return (
		<>
			<SkipLink />
			<main id="design-system-fixtures">
				<PageSection
					labelledBy="design-system-fixtures-title"
					containerVariant="wide"
					rhythm="hero"
				>
					<Stack gap="2" className={css(readingColumn)}>
						<span className={css(eyebrowMonoSm, { color: 'text.muted' })}>計測面 · 内部</span>
						<h1 id="design-system-fixtures-title" className={css(pageTitleHero)}>
							計測用フィクスチャ
						</h1>
						<p lang="ja" className={css(bodySansMd, { textWrap: 'pretty' })}>
							レイアウト契約を実ブラウザで測るための固定データです。公開ページではありません。
						</p>
					</Stack>
				</PageSection>
				<PageSection labelledBy="design-system-tone" containerVariant="wide">
					<SectionHeading id="design-system-tone" title="面の地" />
					<ToneMatrix />
				</PageSection>
				<PageSection labelledBy="design-system-image" containerVariant="wide">
					<SectionHeading id="design-system-image" title="画像の枠" />
					<ImageCls />
				</PageSection>
				<PageSection labelledBy="design-system-table-code" containerVariant="wide">
					<SectionHeading id="design-system-table-code" title="表とコード" />
					<TableCode />
				</PageSection>
				<PageSection labelledBy="design-system-cjk" containerVariant="wide">
					<SectionHeading id="design-system-cjk" title="禁則処理" />
					<CjkLineBreak />
				</PageSection>
			</main>
		</>
	);
}
