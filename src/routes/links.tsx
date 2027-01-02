import { createFileRoute } from '@tanstack/react-router';
import { LinksPage } from '../about/components';
import { ABOUT_LINK_GROUPS } from '../about/profile/links.ts';
import { breadcrumbsChrome } from '../editorial/menu/Breadcrumbs.styles.ts';
import { BreadcrumbJsonLd, Breadcrumbs } from '../editorial/menu/Breadcrumbs.tsx';
import { ProfileIcon } from '../home/profile-icon.tsx';

/**
 * `/links` — published external-link inventory (Issue #390).
 *
 * Thin route per the obligation contract: the inventory lives in
 * `src/about/profile/links.ts` (repo-controlled, owner-published accounts
 * carried over from the predecessor site's link list) and the
 * composition in `src/about/components/LinksPage.tsx`. The route
 * owns only the framework contract — path, loader-free render,
 * head metadata, and the shared chrome (`PublicNav` /
 * `Breadcrumbs` / `BreadcrumbJsonLd`), same convention as
 * `src/routes/contact.tsx` and `src/routes/keyboard.tsx`.
 *
 * The shared menu and `/about` provide direct access. The external-account
 * directory is intentionally omitted from `SITEMAP_ENTRIES`: navigation
 * and crawl discovery are separate decisions
 * (see `src/http/seo/sitemap.ts#SITEMAP_EXCLUSIONS`).
 *
 * The canonical literal stays readable here because
 * `scripts/check-index/boundary.mjs` cross-checks it textually.
 */
export const Route = createFileRoute('/links')({
	head: () => {
		const title = 'samuidoのリンク集 — rebuildup.dev';
		const description = '開発・技術と映像・デザインのX、BOOTH、GitHubなど、samuidoの活動先。';
		const url = 'https://rebuildup.dev/links';
		return {
			meta: [
				{ charSet: 'utf-8' },
				{ name: 'viewport', content: 'width=device-width, initial-scale=1' },
				{ title },
				{ name: 'description', content: description },
				{ property: 'og:type', content: 'website' },
				{ property: 'og:title', content: title },
				{ property: 'og:description', content: description },
				{ property: 'og:url', content: url },
			],
			links: [{ rel: 'canonical', href: url }],
		};
	},
	component: LinksRoute,
});

function LinksRoute() {
	return (
		<>
			<Breadcrumbs className={breadcrumbsChrome} />
			<BreadcrumbJsonLd />
			<LinksPage groups={ABOUT_LINK_GROUPS} portrait={<ProfileIcon />} />
		</>
	);
}
