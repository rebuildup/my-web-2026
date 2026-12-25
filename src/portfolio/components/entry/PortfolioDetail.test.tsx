import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { PortfolioAdjacent, PortfolioProject } from '../../data/schema.ts';
import { PortfolioDetail } from './PortfolioDetail.tsx';

/**
 * The `role` row of the detail header (Issue #813).
 *
 * Same contract as the card: the column mixes the role a person held
 * and the kind of work derived from the facets, and only the first one
 * belongs in it. The detail header shows the facet as its eyebrow word
 * (`· Video`) and as the pill, so a derived value would be a second,
 * weaker copy of a fact the page already states — and, for 5 of the
 * 64 derived values, a contradiction of the eyebrow.
 *
 * The component only sees a stored string, so these cases pin the
 * PUBLIC CONTRACT, not a live path: D1 declares `role` NOT NULL and
 * the loader carries no `role_source`, so no row can be `null` today.
 * The state below arrives with Issue #811's ingest.
 */

function project(overrides: Partial<PortfolioProject> = {}): PortfolioProject {
	return {
		id: 'p-1',
		slug: 'a-project',
		title: 'A project',
		summary: 'A summary.',
		role: null,
		periodStart: 2_020,
		periodEnd: 2_021,
		periodLabel: '2020 — 2021',
		motivationMd: '',
		architectureMd: null,
		constraintsMd: null,
		implementationMd: null,
		evidenceMd: null,
		retrospectiveMd: null,
		facets: ['video'],
		technologies: [],
		visibility: 'public',
		status: 'published',
		evidenceStatus: 'reviewed',
		pinned: false,
		displayOrder: 1,
		createdAt: 0,
		updatedAt: 0,
		links: [],
		media: [],
		...overrides,
	};
}

const adjacent: PortfolioAdjacent = { prev: null, next: null };

describe('PortfolioDetail — the role row (Issue #813)', () => {
	it('drops the role row for a derived value and keeps the facet wording', () => {
		// `role: null` is the value Issue #811's ingest writes for a
		// `facet-derived` row (the column is NOT NULL today, so no live
		// row can be null yet). The kind of work stays where the facets
		// are — the eyebrow word (`· Video`), which is also the ONLY
		// facet surface for a single-facet work since Issue #1586's
		// re-audit removed the lone pill that repeated it.
		const html = renderToStaticMarkup(<PortfolioDetail project={project()} adjacent={adjacent} />);
		expect(html).not.toContain('>Role</dt>');
		expect(html).toContain('· Video');
		expect(html).not.toContain('aria-label="facets"');
		// Neither the derived value nor a kind-of-work label appears.
		expect(html).not.toContain('Video production');
		expect(html).not.toContain('>Kind</dt>');
	});

	it('renders only the facets beyond the eyebrow word as pills', () => {
		// The eyebrow already prints `facets[0]`; the chip row carries
		// the rest, so no word is stated twice (Issue #1586 re-audit).
		const html = renderToStaticMarkup(
			<PortfolioDetail
				project={project({ facets: ['develop', 'design', 'video'] })}
				adjacent={adjacent}
			/>,
		);
		expect(html).toContain('· Develop');
		expect(html).toContain('aria-label="facets"');
		expect(html).toContain('>Design<');
		expect(html).toContain('>Video<');
		// The eyebrow's `facets[0]` word is not repeated inside the
		// chip group (scope the check to the group — the eyebrow's own
		// `· Develop` legitimately remains).
		const groupStart = html.indexOf('aria-label="facets"');
		const group = html.slice(groupStart, groupStart + 2000);
		expect(group).not.toContain('Develop');
	});

	it('drops the role row for a stored facet-kind word', () => {
		// Rows written before the write-path guard can still carry a
		// kind-of-work word in `role` (the loader carries no
		// `role_source`). The surface applies the closed label set, so
		// none of the derived words may print under `Role`.
		for (const role of ['Development', 'Video production', 'Design', 'Production']) {
			const html = renderToStaticMarkup(
				<PortfolioDetail project={project({ role })} adjacent={adjacent} />,
			);
			expect(html).not.toContain('>Role</dt>');
			expect(html).not.toContain(role);
		}
	});

	it('leaves no empty value cell behind when no role is recorded', () => {
		for (const role of [null, '']) {
			const html = renderToStaticMarkup(
				<PortfolioDetail project={project({ role })} adjacent={adjacent} />,
			);
			expect(html).not.toContain('>Role</dt>');
			expect(html).not.toMatch(/<dd[^>]*>\s*<\/dd>/);
			// The period row is unconditional.
			expect(html).toContain('>Period</dt>');
			expect(html).toContain('2020 — 2021');
		}
	});
});
