import { createFileRoute } from '@tanstack/react-router';
import { ABOUT_LINKS } from '../about/profile/links.ts';
import { contactDescription, resolveContactProfiles } from '../contact/labels.ts';
import { getContactChannels } from '../contact/load.ts';
import { ContactPage } from '../contact/page.tsx';
import { breadcrumbsChrome } from '../editorial/menu/Breadcrumbs.styles.ts';
import { BreadcrumbJsonLd, Breadcrumbs } from '../editorial/menu/Breadcrumbs.tsx';

// Compose the public profile directory and the narrower contact choice here.
export const Route = createFileRoute('/contact')({
	loader: async () => {
		const { channels: choices } = await getContactChannels();
		const channels = resolveContactProfiles(choices, ABOUT_LINKS);
		return { channels };
	},
	head: ({ loaderData }) => {
		const title = 'お問い合わせ / Contact — rebuildup.dev';
		const description = contactDescription(loaderData?.channels ?? []);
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
	const { channels } = Route.useLoaderData();
	return (
		<>
			<Breadcrumbs className={breadcrumbsChrome} />
			<BreadcrumbJsonLd />
			<ContactPage channels={channels} />
		</>
	);
}
