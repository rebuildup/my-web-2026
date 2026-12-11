/**
 * Ingest-time rendered SVG store for the dynamic profile surfaces
 * (Issue #1331, ADR-0027 pipeline: async sync → D1 snapshot → image
 * generation → delivery).
 *
 * The band surfaces (`/identity`, `/vitals`, `/top-languages`,
 * `/activity-map`) and the presence chip (`/presence`) used to render
 * their SVG on EVERY GET: three D1 reads plus the compose+render pass,
 * measured at 0.5–1.4 s TTFB. The snapshot write points
 * (`/api/v1/activity/github`, `/api/v1/stats/github`,
 * `/api/v1/presence/discord`) now re-render ONLY the surfaces whose
 * inputs changed — through the exact same compose+render path the GET
 * handlers use — and `put` the bytes into the existing `MEDIA` R2
 * bucket under `github-profile-rendered/`. A GET then costs one R2
 * read and NO D1 read at all; a miss (first deploy, binding absent,
 * render never ran) falls through to the unchanged live render, which
 * is also the LKG/honest-state path.
 *
 * Key scheme — deterministic, nothing time-varying, so invalidation
 * is a plain overwrite on the next ingest:
 *
 *   github-profile-rendered/<surface>/<theme>-<layout>.svg
 *   github-profile-rendered/presence/default.svg
 *
 * `<theme>` is `dark` | `light`, `<layout>` is `desktop` | `mobile`
 * (the same query contract the GET handlers accept; `?grid=1` is a
 * review overlay and ALWAYS renders live — stored objects never carry
 * grid markup).
 *
 * Freshness boundary — the one honest-state input that is NOT a
 * snapshot byte: Discord presence flips `ok → stale` once
 * `PRESENCE_FRESHNESS_MS` has elapsed since the snapshot's own
 * `generatedAt` (`./model.ts`). A stored SVG frozen at ingest time
 * would keep claiming "Online" past that boundary, so `identity` and
 * `presence` objects carry `customMetadata['fresh-until']` =
 * `generatedAt + PRESENCE_FRESHNESS_MS` **only while the composed
 * state is `ok`** (stale/unavailable are time-independent and need no
 * expiry). `readRenderedSurface` treats an expired object as a miss
 * and the live path renders the honest stale variant; the next
 * presence ingest overwrites the object anyway.
 *
 * Failure isolation: a render or `put` failure never fails the ingest
 * — the snapshot row is already the source of truth and the GET
 * fallback keeps serving live renders. Failures are recorded through
 * the audit logger (`http.github-profile.rendered`), field-minimal.
 */

import { createAuditLogger } from '../../../logging/logger.ts';
import {
	type BandStats,
	composeBand1Model,
	composeBand2Model,
	renderBand1Svg,
	renderBand2Svg,
	renderTopLangsSvg,
	renderVitalsSvg,
} from '../data/bands.ts';
import { PRESENCE_FRESHNESS_MS, composeProfileCardModel } from '../data/model.ts';
import {
	type ProfileSnapshotEnv,
	readActivityPayloadStrict,
	readPresencePayloadStrict,
	readStatsPayloadStrict,
} from '../snapshot/reads.ts';
import { renderPresenceSvg } from '../surfaces/presence.ts';
import {
	avatarFromSnapshot,
	bandStatsFromSnapshot,
	parseStatsSnapshot,
} from '../works/stats-source.ts';
import { GITHUB_PROFILE_RENDER_CONTRACT, svgRenderContract } from './contract.ts';

const logger = createAuditLogger('http.github-profile.rendered');

/** R2 key prefix for ingest-rendered surface SVGs. */
export const RENDERED_PREFIX = 'github-profile-rendered/';

export type RenderedSurface = 'identity' | 'vitals' | 'top-languages' | 'activity-map' | 'presence';

export interface RenderedVariant {
	readonly theme: 'dark' | 'light';
	readonly mobile: boolean;
}

const BAND_VARIANTS: readonly RenderedVariant[] = [
	{ theme: 'dark', mobile: false },
	{ theme: 'dark', mobile: true },
	{ theme: 'light', mobile: false },
	{ theme: 'light', mobile: true },
];

/** Presence has no theme/layout contract — one canonical object. */
const PRESENCE_VARIANT: RenderedVariant = { theme: 'dark', mobile: false };

export function variantsFor(surface: RenderedSurface): readonly RenderedVariant[] {
	return surface === 'presence' ? [PRESENCE_VARIANT] : BAND_VARIANTS;
}

/**
 * Deterministic object key for one surface variant. Nothing
 * time-varying is embedded: the next ingest overwrites in place.
 */
export function renderedKey(surface: RenderedSurface, variant: RenderedVariant): string {
	if (surface === 'presence') return `${RENDERED_PREFIX}presence/default.svg`;
	return `${RENDERED_PREFIX}${surface}/${variant.theme}-${variant.mobile ? 'mobile' : 'desktop'}.svg`;
}

export interface RenderedEnv extends ProfileSnapshotEnv {
	MEDIA?: R2Bucket;
}

function customMetadataFreshUntil(discord: {
	readonly state: string;
	readonly observedAt: string | null;
}): string | undefined {
	if (discord.state !== 'ok' || !discord.observedAt) return undefined;
	const observedMs = Date.parse(discord.observedAt);
	if (Number.isNaN(observedMs)) return undefined;
	return new Date(observedMs + PRESENCE_FRESHNESS_MS).toISOString();
}

/**
 * Render one surface variant through the SAME compose+render path the
 * GET handler uses (`grid` is always off — the review overlay is a
 * live-render-only concern). Returns the SVG text plus the optional
 * `fresh-until` metadata for time-derived honest states.
 */
async function renderSurfaceVariant(
	surface: RenderedSurface,
	variant: RenderedVariant,
	now: number,
	inputs: {
		readonly cardModel: ReturnType<typeof composeProfileCardModel>;
		readonly band: { readonly stats: BandStats; readonly avatarDataUri: string | null };
		readonly activityPayload: unknown;
	},
): Promise<{ svg: string; freshUntil?: string }> {
	const freshUntil =
		surface === 'identity' || surface === 'presence'
			? customMetadataFreshUntil(inputs.cardModel.discord)
			: undefined;
	switch (surface) {
		case 'identity':
			return {
				svg: renderBand1Svg(
					composeBand1Model({
						theme: variant.theme,
						mobile: variant.mobile,
						model: inputs.cardModel,
						stats: inputs.band.stats,
						avatarDataUri: inputs.band.avatarDataUri,
						now,
					}),
				),
				freshUntil,
			};
		case 'vitals':
			return {
				svg: renderVitalsSvg(
					{ theme: variant.theme, mobile: variant.mobile, stats: inputs.band.stats },
					{},
				),
			};
		case 'top-languages':
			return {
				svg: renderTopLangsSvg(
					{ theme: variant.theme, mobile: variant.mobile, stats: inputs.band.stats },
					{},
				),
			};
		case 'activity-map':
			return {
				svg: renderBand2Svg(
					composeBand2Model({
						theme: variant.theme,
						mobile: variant.mobile,
						activityPayload: inputs.activityPayload,
						now,
					}),
				),
			};
		case 'presence':
			return { svg: renderPresenceSvg(inputs.cardModel), freshUntil };
	}
}

/**
 * Re-render the given surfaces for every variant and store the bytes
 * in `MEDIA`. Reads each D1 snapshot ONCE regardless of how many
 * surfaces were requested. Never throws: per-surface failures are
 * audited and the remaining surfaces still store — the snapshot row
 * stays the source of truth and GET keeps its live-render fallback.
 */
export async function refreshRenderedSurfaces(
	env: RenderedEnv,
	surfaces: readonly RenderedSurface[],
): Promise<{ stored: number; failed: readonly RenderedSurface[] }> {
	const bucket = env.MEDIA;
	if (!bucket || typeof bucket.put !== 'function' || surfaces.length === 0) {
		return { stored: 0, failed: [] };
	}
	const now = Date.now();
	const [activityRead, presenceRead, statsRead] = await Promise.all([
		readActivityPayloadStrict(env.DB),
		readPresencePayloadStrict(env.DB),
		readStatsPayloadStrict(env.DB),
	]);
	// A failed READ is not the same as an absent row (Issue #1370):
	// the lenient `null` would render the honest "unmeasured" variant,
	// but persisting it would overwrite good stored bytes — and only
	// presence carries `fresh-until`, so the degradation would serve
	// until the next successful ingest. Map each failed read to the
	// surfaces whose output derives from it and skip ONLY those; a
	// genuinely absent row still renders and stores the empty state.
	const degraded = new Set<RenderedSurface>();
	if (statsRead.status === 'error') {
		degraded.add('identity');
		degraded.add('vitals');
		degraded.add('top-languages');
	}
	if (activityRead.status === 'error') {
		degraded.add('activity-map');
		degraded.add('identity');
		degraded.add('presence');
	}
	if (presenceRead.status === 'error') {
		degraded.add('identity');
		degraded.add('presence');
	}
	const activityPayload = activityRead.status === 'ok' ? activityRead.payload : null;
	const presencePayload = presenceRead.status === 'ok' ? presenceRead.payload : null;
	const statsPayload = statsRead.status === 'ok' ? statsRead.payload : null;
	const statsSnapshot = parseStatsSnapshot(statsPayload);
	const inputs = {
		cardModel: composeProfileCardModel({
			activityPayload,
			presencePayload,
			expectedPresenceUserId: env.DISCORD_PRESENCE_USER_ID,
			now,
			// The band surfaces never render work tiles; skipping the
			// portfolio projection keeps ingest cheap (same as the GET
			// handlers, which pass `projects: []`).
			projects: [],
		}),
		band: {
			stats: bandStatsFromSnapshot(statsSnapshot),
			avatarDataUri: avatarFromSnapshot(statsSnapshot),
		},
		activityPayload,
	};

	let stored = 0;
	const failed: RenderedSurface[] = [];
	for (const surface of surfaces) {
		if (degraded.has(surface)) {
			failed.push(surface);
			logger.audit('render-refresh-skipped', {
				surface,
				reason: 'snapshot-read-error',
			});
			continue;
		}
		try {
			for (const variant of variantsFor(surface)) {
				const { svg, freshUntil } = await renderSurfaceVariant(surface, variant, now, inputs);
				// Issue #1451: never persist bytes that cannot pass the
				// render-contract check — an unmarked object would be a
				// permanent miss on the GET fast path anyway.
				if (svgRenderContract(svg) !== GITHUB_PROFILE_RENDER_CONTRACT) {
					throw new Error(`render-contract marker missing on ${surface}`);
				}
				await bucket.put(renderedKey(surface, variant), svg, {
					httpMetadata: { contentType: 'image/svg+xml; charset=utf-8' },
					...(freshUntil ? { customMetadata: { 'fresh-until': freshUntil } } : {}),
				});
				stored += 1;
			}
		} catch (error) {
			failed.push(surface);
			logger.audit('render-refresh-failed', {
				surface,
				error: error instanceof Error ? error.message : String(error),
			});
		}
	}
	if (stored > 0 || failed.length > 0) {
		logger.audit('render-refresh', {
			surfaces: surfaces.join(','),
			stored,
			failed: failed.join(','),
		});
	}
	return { stored, failed };
}

/**
 * Schedule a post-ingest re-render without adding ingest latency:
 * `executionCtx.waitUntil` on the Worker, and an inline await only
 * when no ExecutionContext exists (unit tests calling
 * `router.fetch(req, env)` without one — same convention as
 * `src/http/github-readme-stats/router.ts`). A refresh failure is
 * audited inside `refreshRenderedSurfaces`; the returned promise
 * never rejects, so `waitUntil` can never surface an ingest error.
 */
export async function scheduleRenderedRefresh(
	c: { env: RenderedEnv; executionCtx?: { waitUntil?: (p: Promise<unknown>) => void } },
	surfaces: readonly RenderedSurface[],
): Promise<void> {
	// Defensive: `refreshRenderedSurfaces` is written never to throw,
	// but a `waitUntil` rejection must be impossible by construction.
	const run = refreshRenderedSurfaces(c.env, surfaces).catch((error) => {
		logger.audit('render-refresh-failed', {
			surfaces: surfaces.join(','),
			error: error instanceof Error ? error.message : String(error),
		});
	});
	let ctx: { waitUntil?: (p: Promise<unknown>) => void } | undefined;
	try {
		ctx = c.executionCtx;
	} catch {
		ctx = undefined;
	}
	if (ctx && typeof ctx.waitUntil === 'function') {
		ctx.waitUntil(run);
		return;
	}
	await run;
}

/**
 * GET fast path: return the stored SVG for one surface variant, or
 * `null` when the object is absent, the binding is unusable, or the
 * `fresh-until` honesty boundary has passed (presence `ok → stale`
 * is time-derived — an expired object must not keep claiming a live
 * status). Callers treat `null` as "render live", which is also the
 * self-heal path before the first post-deploy ingest.
 */
export async function readRenderedSurface(
	bucket: R2Bucket | undefined,
	surface: RenderedSurface,
	variant: RenderedVariant,
	now: number = Date.now(),
): Promise<string | null> {
	if (!bucket || typeof bucket.get !== 'function') return null;
	try {
		const object = await bucket.get(renderedKey(surface, variant));
		if (!object) return null;
		const freshUntil = object.customMetadata?.['fresh-until'];
		if (freshUntil) {
			const freshUntilMs = Date.parse(freshUntil);
			if (!Number.isNaN(freshUntilMs) && freshUntilMs <= now) return null;
		}
		const svg = await object.text();
		// Issue #1451: the stored bytes must carry the CURRENT render
		// contract. An object rendered before a renderer change has no
		// marker (or an older one) and is a miss — the live path renders
		// the current generation and the next ingest overwrites it.
		return svgRenderContract(svg) === GITHUB_PROFILE_RENDER_CONTRACT ? svg : null;
	} catch {
		return null;
	}
}
