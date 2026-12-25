import { createFileRoute } from '@tanstack/react-router';
import { PageHero } from '../editorial/primitives/blocks/scaffold/PageHero.tsx';
import { getPrivacyNoticeData } from '../home/privacy/load.ts';
import { PrivacyRegistry } from '../home/privacy/registry.tsx';

/**
 * `/privacy` — the dedicated data-lifecycle notice surface (Issue
 * #1490, parent #1486; page structure Issue #1508).
 *
 * Home carries only the short pointer (`/#data-notice` →
 * `/privacy#data-notice`); the published registry itself lives
 * here. The route is an ENTRY surface, so it opens with the shared
 * `PageHero` composition every public page uses (Issue #1163,
 * ADR-0023 §3): without it the notice rendered as a bare
 * `<details>` floating in `<main>` — a disclosure widget with no
 * page title, which the owner read as a main element treated
 * inconsistently (report 2026-12-17).
 *
 * Chrome convention matches `/now`: `PublicNav` + `PageHero` +
 * `<main id="main">`. Breadcrumb chrome stays unmounted — the
 * structured-data contract (`src/editorial/structured-data/
 * contract.json`) records `/privacy` as a minimal composition
 * that emits no JSON-LD; adding the chain is a separate decision.
 *
 * The registry composition (Issue #1559; round-4 recomposition per
 * Issue #1551) lives in `src/home/privacy/registry.tsx`: the same
 * published projection `PrivacyNotice` renders in the Home footer,
 * re-composed as a READER structure for the dedicated surface — the
 * overview (要点: the deletion channel as the one operation face, the
 * two-group index on the ground) and, inside the one
 * `<details open id="data-notice">`, each entry as its own native
 * disclosure at the 800 px reading measure on the unbroken page
 * ground, grouped by whether data leaves the deployment. No
 * half-width card columns, no sunken plate.
 * `PrivacyNotice` itself is
 * untouched — Home's footer mounts it, and Home is not in this
 * Issue's scope. The published-entry fail-closed filter still runs
 * inside `getPrivacyNoticeData()`.
 */
export const Route = createFileRoute('/privacy')({
	loader: () => getPrivacyNoticeData(),
	head: () => {
		const title = 'Data and retention — rebuildup.dev';
		const description = 'Data and retention information for rebuildup.dev.';
		return {
			meta: [
				{ title },
				{ name: 'description', content: description },
				{ property: 'og:type', content: 'website' },
				{ property: 'og:title', content: title },
				{ property: 'og:description', content: description },
				{ property: 'og:url', content: 'https://rebuildup.dev/privacy' },
			],
			links: [{ rel: 'canonical', href: 'https://rebuildup.dev/privacy' }],
		};
	},
	component: PrivacyRoute,
});

function PrivacyRoute() {
	const notice = Route.useLoaderData();
	return (
		<>
			{/* Issue #1657 follow-up — the hero carries the page's only <h1>,
			    so it belongs INSIDE the main landmark. Outside it, a reader
			    navigating by landmark reaches the content without ever meeting
			    the page title (`/design-system` had the same defect, #1321). */}
			<main id="main">
				<PageHero
					labelledBy="privacy-hero-title"
					eyebrow="/privacy"
					title="データと保持期間"
					titleEn="Data and retention"
					description="このサイトが保存するデータ、保持期間、削除方法、第三者への送信を一覧にしています。"
				/>
				<PrivacyRegistry {...notice} />
			</main>
		</>
	);
}
