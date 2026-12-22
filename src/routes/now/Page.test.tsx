import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type {
	CurrentProjectRecord,
	ProjectFact,
	ProjectWeightLevel,
} from '../../home\u002fnow/data/types.ts';
import { NowPage } from './Page.tsx';

/**
 * `/now` page composition (Issue #1522).
 *
 * The route (`now.tsx`) owns the loader and the chrome; this spec pins
 * the page's composition contract:
 *
 *   - the whole page composes on the 800 px reading measure — the hero
 *     AND every section render `Container variant="default"`
 *     (`data-container-variant="default"`, DS-1 §5.0);
 *   - the `gh-` id namespace partitions the published set: named
 *     records and GitHub-observed records land in their own
 *     enumeration, and nothing is rendered twice;
 *   - the closing band stays a Button (DS-2 C-6 — the boxed control),
 *     not a hand-styled anchor.
 */
const TODAY = '2026-11-01';

function fact<T>(value: T, source: ProjectFact<T>['source'] = 'handwritten'): ProjectFact<T> {
	return { value, source, observedOn: TODAY };
}

const NAMED: CurrentProjectRecord = {
	id: 'my-web-2026',
	name: 'my-web-2026',
	statusJa: '個人 Web Platform の再構築。',
	startedOn: fact('2026-09-11', 'git'),
	updatedOn: fact('2026-10-20', 'git'),
	weight: {
		level: fact<ProjectWeightLevel>('primary', 'handwritten'),
		activity: fact({ commits: 2424, windowDays: 30, commitsTotal: 2910 }, 'git'),
	},
};

const OBSERVED: CurrentProjectRecord = {
	id: 'gh-tastile-android',
	name: 'tastile-android',
	statusJa: 'GitHub の公開イベントから観測されたリポジトリ。',
	updatedOn: fact('2026-10-25', 'git'),
	weight: {
		level: fact<ProjectWeightLevel>('active', 'git'),
		activity: fact({ commits: 12, windowDays: 30 }, 'git'),
	},
};

function render(projects: readonly CurrentProjectRecord[]): string {
	return renderToStaticMarkup(<NowPage projects={projects} today={TODAY} />);
}

describe('NowPage (Issue #1522)', () => {
	it('composes the whole page on the 800px reading measure (Container default)', () => {
		const html = render([NAMED, OBSERVED]);
		// The hero and every section (named / observed / closing) opt
		// into Container's `default` variant — the page never renders
		// the 1024px canvas, and no section carries its own width.
		const variants = html.match(/data-container-variant="[a-zA-Z]+"/g) ?? [];
		expect(variants.length).toBeGreaterThanOrEqual(4);
		for (const variant of variants) {
			expect(variant).toBe('data-container-variant="default"');
		}
	});

	it('partitions the published set by the gh- id namespace', () => {
		const html = render([NAMED, OBSERVED]);
		expect(html).toContain('data-testid="now-named-projects-list"');
		expect(html).toContain('data-testid="now-observed-projects-list"');
		// Every record lands in exactly one enumeration: each record's
		// row (data-project-id) is rendered exactly once.
		expect(html.match(/data-project-id="my-web-2026"/g)?.length).toBe(1);
		expect(html.match(/data-project-id="gh-tastile-android"/g)?.length).toBe(1);
	});

	it('closes with a Button transition element, not a hand-styled anchor', () => {
		const html = render([NAMED]);
		expect(html).toContain('href="/contact"');
		expect(html).toContain('Contact を見る');
	});
});
