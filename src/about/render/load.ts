import type { PortfolioEnv, PortfolioLoader } from '../../portfolio/data/contract.ts';
import type { PortfolioProject } from '../../portfolio/data/schema.ts';
import { publishedPortfolioLoader } from '../../portfolio/load.ts';
import { ABOUT_DATA } from '../profile/data.ts';
import { SKILLS } from '../profile/skills.ts';
import type { AboutData, AboutPageData } from '../profile/types.ts';

/**
 * `about` loader — the only thing the route reaches for when it
 * needs `/about` data.
 *
 * Identity and external handles are repo-controlled (see
 * `data.ts`). The `experience` subset flows from the canonical
 * portfolio loader so the public-visibility boundary enforced
 * there is preserved by construction — unlisted / draft /
 * archived rows never reach the about page even when their slug
 * is listed in `ABOUT_DATA.experienceSlugs`.
 *
 * DI seam: `loadAbout(env, data)` takes the env-like object as
 * its first argument so tests can construct a fake env without
 * pulling `cloudflare:workers`. This mirrors the portfolio
 * loader's DI seam and the home reactions pattern.
 *
 * The function accepts an optional `data` override so tests can
 * swap the repo-controlled copy without monkey-patching the
 * module. Production callers always omit it.
 */

export interface AboutEnv {
	DB?: D1Database;
	MEDIA?: R2Bucket;
	MEDIA_PUBLIC_BASE_URL?: string;
}

export type AboutLoader = (
	env: AboutEnv,
	data?: AboutData,
	loader?: PortfolioLoader,
) => Promise<AboutPageData>;

/**
 * Resolve the `experience` subset of portfolio projects in
 * narrative order. The canonical sort (`pinned DESC,
 * display_order ASC, updated_at DESC, id ASC`) is NOT honoured
 * here — the order is defined by `data.experienceSlugs`, which is
 * the story arc the visitor should read.
 *
 * Slugs that resolve to `null` (unknown / non-public) are
 * silently dropped. The visitor page must not surface a
 * affordance the data layer no longer backs.
 *
 * Each lookup is independent. Never use a stale record when its
 * visibility cannot be checked, or turn a failed read into an empty list.
 */
async function resolveExperience(
	loader: PortfolioLoader,
	slugs: readonly string[],
): Promise<Pick<AboutPageData, 'experience' | 'experienceUnavailable'>> {
	const results = await Promise.allSettled(
		slugs.map(async (slug) => loader.loadPortfolioProject(slug)),
	);
	const experience: PortfolioProject[] = [];
	let experienceUnavailable = false;
	for (const result of results) {
		if (result.status === 'rejected') experienceUnavailable = true;
		else if (result.value) experience.push(result.value);
	}
	return { experience, experienceUnavailable };
}

/**
 * Default loader — reads portfolio through D1 via the
 * `publishedPortfolioLoader` seam, so a verified
 * `portfolio_publication` generation can update CMS authoring
 * content without a redeploy (Issue #1787).
 */
export const loadAbout: AboutLoader = async (env, data = ABOUT_DATA, loader?: PortfolioLoader) => {
	const experience = await (loader
		? Promise.resolve(loader)
		: publishedPortfolioLoader(env as PortfolioEnv)
	).then(
		(portfolioLoader) => resolveExperience(portfolioLoader, data.experienceSlugs),
		() => ({ experience: [], experienceUnavailable: true }),
	);
	return {
		identity: data.identity,
		skills: SKILLS.map(({ id, name }) => ({ id, name })),
		...experience,
		externalHandles: data.externalHandles,
	};
};
