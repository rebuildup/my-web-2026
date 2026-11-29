import { createFileRoute, notFound } from '@tanstack/react-router';
import { AtlasHome } from '../-atlas';
import { ProposalChrome } from '../-chrome';
import { isProposalSlug, loadProposalData } from '../-data';
import { ExhibitionHome } from '../-exhibition';
import { KineticHome } from '../-kinetic';

/**
 * `/proposals/$proposal` — Issue #1364 art-direction evaluation
 * surface (home variants). Prototype only: real production data,
 * non-indexable, not linked from navigation. Selection happens on
 * owner review; nothing here ships to `/`.
 */
export const Route = createFileRoute('/proposals/$proposal/')({
	loader: async () => loadProposalData(),
	head: () => ({
		meta: [{ name: 'robots', content: 'noindex' }],
	}),
	component: ProposalHomeRoute,
});

function ProposalHomeRoute() {
	const { proposal } = Route.useParams();
	const data = Route.useLoaderData();
	if (!isProposalSlug(proposal)) throw notFound();
	switch (proposal) {
		case 'exhibition':
			return (
				<ProposalChrome proposal={proposal} surface="home">
					<ExhibitionHome data={data} />
				</ProposalChrome>
			);
		case 'kinetic':
			return (
				<ProposalChrome proposal={proposal} surface="home">
					<KineticHome data={data} />
				</ProposalChrome>
			);
		case 'atlas':
			return (
				<ProposalChrome proposal={proposal} surface="home">
					<AtlasHome data={data} />
				</ProposalChrome>
			);
	}
}
