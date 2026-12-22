import { createFileRoute } from '@tanstack/react-router';
import { PublicNav } from '../editorial/menu';
import { PageHero } from '../editorial/primitives/blocks/scaffold/PageHero.tsx';
import { Container } from '../editorial/primitives/layout/Container.tsx';
import { getPrivacyNoticeData } from '../home\u002fprivacy/load.ts';
import { PrivacyNotice } from '../home\u002fprivacy/notice.tsx';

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
 * The notice itself is unchanged: `details#data-notice` stays
 * `open` with the same summary wording, and the published-entry
 * fail-closed filter still runs inside `getPrivacyNoticeData()`.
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
			<PublicNav />
			<PageHero
				labelledBy="privacy-hero-title"
				eyebrow="/privacy"
				title="データと保持期間"
				titleEn="Data and retention"
				description="このサイトが保存するデータ、保持期間、削除方法、第三者への送信を一覧にしています。"
			/>
			<main id="main">
				<Container>
					<PrivacyNotice {...notice} />
				</Container>
			</main>
		</>
	);
}
