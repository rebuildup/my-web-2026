import { createFileRoute, notFound } from '@tanstack/react-router';
import { AtlasPortfolio } from '../-atlas';
import { ProposalChrome } from '../-chrome';
import { isProposalSlug, loadProposalData } from '../-data';
import { ExhibitionPortfolio } from '../-exhibition';
import { KineticPortfolio } from '../-kinetic';

/**
 * `/proposals/$proposal/portfolio` — Issue #1364 art-direction
 * evaluation surface (portfolio variants). Prototype only: real
 * production data, non-indexable, not linked from navigation.
 */
export const Route = createFileRoute('/proposals/$proposal/portfolio')({
	loader: async () => loadProposalData(),
	head: () => ({
		meta: [{ name: 'robots', content: 'noindex' }],
	}),
	component: ProposalPortfolioRoute,
});

function ProposalPortfolioRoute() {
	const { proposal } = Route.useParams();
	const data = Route.useLoaderData();
	if (!isProposalSlug(proposal)) throw notFound();
	switch (proposal) {
		case 'exhibition':
			return (
				<ProposalChrome proposal={proposal} surface="portfolio">
					<ExhibitionPortfolio data={data} />
				</ProposalChrome>
			);
		case 'kinetic':
			return (
				<ProposalChrome proposal={proposal} surface="portfolio">
					<KineticPortfolio data={data} />
				</ProposalChrome>
			);
		case 'atlas':
			return (
				<ProposalChrome proposal={proposal} surface="portfolio">
					<AtlasPortfolio data={data} />
				</ProposalChrome>
			);
	}
}
