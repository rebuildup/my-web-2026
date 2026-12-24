import { createFileRoute } from '@tanstack/react-router';
import { getContactChannels } from '../contact/load.ts';
import { ContactPage } from '../contact/page.tsx';
import { breadcrumbsChrome } from '../editorial/menu/Breadcrumbs.styles.ts';
import { BreadcrumbJsonLd, Breadcrumbs } from '../editorial/menu/Breadcrumbs.tsx';
import { PageClosing } from '../editorial/primitives/blocks/PageClosing.tsx';
import { PrivacyNoticeCompact } from '../home/privacy/compact.tsx';
import { getCompactPrivacyNotice } from '../home/privacy/load.ts';
import { getHomeReactions } from '../home/public.ts';
import { ReactionsWidget } from '../home/reactions/widget.tsx';

/**
 * `/contact` route (Issue #103, Issue #199, rebuilt by Issue #1558).
 *
 * Contract (owner decision 2026-12-24, recorded on Issue #1558):
 *
 *   - The page exists so a visitor can pick a route to reach the
 *     person. It lists the channels the owner PUBLISHED
 *     (`src/contact/channels.json#active`) and states what each is for.
 *   - Publication is the gate, not elapsed time. There is no
 *     `verified_at` in the record and no date in the payload, the meta
 *     description or the rendered text.
 *   - A repository is not a contact route: the site's own source used
 *     to be the only listed channel, and it is retired.
 *   - No form submit (no backend endpoint), no pricing, no invented
 *     address.
 *
 * The data layer (`src/contact/public.ts`) is the sole place that reads
 * `channels.json` and runs the gate; the route calls
 * `getContactChannels()` once and passes the projected result down.
 *
 * Chrome convention (Issue #199, revised by Issue #1616). The shared
 * header is mounted once at the `__root` level — see
 * `src/routes/about.tsx` for the rationale. This route renders only its
 * own `<Breadcrumbs />` / `<BreadcrumbJsonLd />`.
 */
export const CONTACT_REACTIONS_TARGET = 'contact-page';

export const Route = createFileRoute('/contact')({
	loader: async () => {
		const { channels } = await getContactChannels();
		const [reactions, privacyNotice] = await Promise.all([
			getHomeReactions({ data: { target: CONTACT_REACTIONS_TARGET } }),
			// Issue #370 — compact data-notice pointer for the reaction
			// surface below (see `src/routes/about.tsx`).
			getCompactPrivacyNotice(),
		]);
		return { channels, reactions, privacyNotice };
	},
	head: () => {
		const title = 'Contact — rebuildup.dev';
		// Issue #1558 — the description states what the page is for. The
		// old one led with 「re-verified」, which described the owner's
		// audit clock rather than anything a visitor can use.
		const description =
			'公開している連絡経路の一覧です。各アカウントの用途を添えているので、用件に合うものを選べます。';
		return {
			meta: [
				{ charSet: 'utf-8' },
				{ name: 'viewport', content: 'width=device-width, initial-scale=1' },
				{ title },
				{ name: 'description', content: description },
				{ property: 'og:type', content: 'website' },
				{ property: 'og:title', content: title },
				{ property: 'og:description', content: description },
				{ property: 'og:url', content: 'https://rebuildup.dev/contact' },
			],
			links: [{ rel: 'canonical', href: 'https://rebuildup.dev/contact' }],
		};
	},
	component: ContactRoute,
});

function ContactRoute() {
	const { channels, reactions, privacyNotice } = Route.useLoaderData();
	return (
		<>
			<Breadcrumbs className={breadcrumbsChrome} />
			<BreadcrumbJsonLd />
			<ContactPage channels={channels} />
			{/* Issue #1657 — the page end is the shared closing band:
			    the reaction widget on the reading measure, the retention
			    pointer as its footnote. Not a hand-rolled wrapper. */}
			<PageClosing
				reactions={<ReactionsWidget data={reactions} />}
				notice={<PrivacyNoticeCompact {...privacyNotice} bare />}
			/>
		</>
	);
}
