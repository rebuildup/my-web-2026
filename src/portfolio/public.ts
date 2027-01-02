import { env } from 'cloudflare:workers';
import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { createAuditLogger } from '../logging/logger.ts';
import { reviewedDestination } from './data/exhibit.ts';
import { SlugSchema } from './data/schema.ts';
import { homeWorks } from './data/selected.ts';
import { createD1PortfolioLoader, publishedPortfolioLoader, videoAdjacent } from './load.ts';
import { composeMediaUrl } from './media/assets.ts';
import { selectPortfolioVideo } from './media/facade.ts';
import { notionProjects, publishedProjects, readPublication } from './notion/reader.ts';
import { withPublicErrorBoundary } from './public-errors.ts';

const listLogger = createAuditLogger('portfolio.public');

/**
 * TanStack Start server-function surface for the portfolio
 * obligation — PUBLIC ONLY.
 *
 * Each exported function follows the home reactions pattern:
 *   * `createServerFn().validator(zSchema).handler(...)`
 *   * the handler resolves `env` inside `.handler()` so client
 *     bundles never see `cloudflare:workers`,
 *   * tests reach the underlying `Impl` directly via DI (see
 *     `load.test.ts`).
 *
 * Public-visibility contract:
 *   These server fns are the ONLY public surface that reads
 *   portfolio data. They never accept a `visibility` selector —
 *   unlisted / draft / archived rows are unreachable through
 *   this surface, even by slug. Admin / preview surfaces that
 *   need wider visibility will get their own server fns (not
 *   here — this module owns the public contract only).
 *
 * Cross-references:
 *   * `src/home/reactions/load.ts` — the pattern this file mirrors.
 *   * ADR-0011 consumer pattern — D1 is read by the loader,
 *     never by routes directly.
 *   * `src/portfolio/public-errors.ts` — the redaction boundary
 *     every handler below runs its read through (Issue #457). A D1
 *     failure message must not reach the rendered screen.
 */

const ListOptsSchema = z
	.object({
		facets: z.array(z.enum(['develop', 'video', 'design', 'other'])).optional(),
		cursor: z.string().min(1).max(2048).nullable().optional(),
		limit: z.number().int().min(1).max(500).optional(),
	})
	.optional();

function workLinkLabel(host: string, label: string | null) {
	if (host === 'github.com') return 'GitHub';
	if (host === 'youtu.be' || host === 'youtube.com' || host.endsWith('.youtube.com'))
		return 'YouTube';
	if (host === 'booth.pm' || host.endsWith('.booth.pm')) return 'BOOTH';
	if (host === 'x.com' || host === 'twitter.com' || host.endsWith('.x.com')) return 'X';
	return label?.trim() || host;
}

// Read pins from the full public snapshot, independently of D1 pagination and ranking.
export const listHomeWorks = createServerFn({ method: 'GET' }).handler(async () =>
	withPublicErrorBoundary('list', async () =>
		// A D1 read failure degrades this one call site to the bundled
		// snapshot: the home works list keeps yesterday's entries
		// rather than erroring the whole boundary for every visitor.
		homeWorks(
			await publishedProjects(env.DB).catch((err) => {
				listLogger.error('list works publication read failed; serving bundled snapshot', err);
				return notionProjects();
			}),
		).map(({ slug, title, media, summary, links }) => {
			const cover =
				media.find((m) => m.isCover && m.contentType.startsWith('image/')) ??
				media.find((m) => m.contentType.startsWith('image/'));
			const paragraphs = summary
				.split(/\n\s*\n/)
				.map((text) => text.trim())
				.filter(Boolean);
			const description =
				paragraphs.find((text) => text.length <= 100 && /担当しました|制作しました/.test(text)) ??
				paragraphs.find((text) => text !== title);
			const seen = new Set<string>();
			const destinations = [...links]
				.sort((a, b) => a.displayOrder - b.displayOrder)
				.flatMap((link) => {
					const reviewed = reviewedDestination(link.url);
					if (reviewed?.notice) return [];
					const href = reviewed?.url ?? link.url;
					if (!URL.canParse(href)) return [];
					const url = new URL(href);
					if (url.protocol !== 'https:' || url.username || url.password || seen.has(url.href))
						return [];
					seen.add(url.href);
					const githubDemo =
						link.kind === 'demo' &&
						url.hostname.replace(/^www\./, '') === 'github.com' &&
						!reviewed?.label;
					return [
						{
							href: url.href,
							label: githubDemo
								? '操作デモ'
								: (reviewed?.label ??
									workLinkLabel(url.hostname.replace(/^www\./, ''), link.label)),
							showLabelOnMobile: githubDemo,
						},
					];
				});
			return {
				slug,
				title,
				cover: cover ? composeMediaUrl(env, cover.r2Key) : null,
				description: description ?? '',
				links: destinations,
			};
		}),
	),
);

/**
 * Detail surface read: project + adjacent refs in ONE server call.
 *
 * `readPublication` resolves the CMS generation once so the loader
 * and the response's `generation` describe the same publication —
 * the route publishes it as a meta tag so an operator can verify
 * which generation the deployed reader served (Issue #1787).
 */
export const loadPortfolioDetail = createServerFn({ method: 'GET' })
	.validator(z.object({ slug: SlugSchema }))
	.handler(async ({ data }) =>
		withPublicErrorBoundary('project', async () => {
			const { projects, generation } = await readPublication(
				(env as unknown as Parameters<typeof createD1PortfolioLoader>[0]).DB,
			);
			const loader = createD1PortfolioLoader(
				env as unknown as Parameters<typeof createD1PortfolioLoader>[0],
				{ cmsProjects: projects },
			);
			const project = await loader.loadPortfolioProject(data.slug);
			const adjacent =
				project?.facets.includes('video') && selectPortfolioVideo(project.links)
					? await videoAdjacent(loader, project.slug)
					: await loader.loadPortfolioAdjacent(data.slug);
			return { project, adjacent, generation };
		}),
	);

export const listPortfolioProjects = createServerFn({ method: 'GET' })
	.validator(ListOptsSchema)
	.handler(async ({ data }) =>
		withPublicErrorBoundary('list', async () => {
			const loader = await publishedPortfolioLoader(
				env as unknown as Parameters<typeof publishedPortfolioLoader>[0],
			);
			const opts = data ?? {};
			// PUBLIC CONTRACT: facets + cursor + limit only.
			// No visibility selector is exposed here — see file header.
			return loader.listPortfolioProjects({
				facets: opts.facets,
				cursor: opts.cursor ?? null,
				limit: opts.limit,
			});
		}),
	);
