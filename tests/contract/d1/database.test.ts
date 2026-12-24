import { SELF, applyD1Migrations, env } from 'cloudflare:test';
/// <reference path="../../../node_modules/@cloudflare/vitest-plugin/types/cloudflare-test.d.ts" />
import { beforeAll, describe, expect, it } from 'vitest';
import { probeCloudflareHealth } from '../../../src/cloudflare/health.ts';
import { REACTIONS_MIGRATIONS } from '../../support/reactions-schema.ts';

/**
 * D1 binding SELF smoke for my-web-2026.
 *
 * Runs in the `integration` project (workerd via
 * `@cloudflare/vitest-plugin`). The `cloudflare:test` virtual module
 * exposes the Worker entrypoint through `SELF.fetch(request)` and
 * the bindings declared in `cloudflare.config.ts` through helpers like
 * `applyD1Migrations`.
 *
 * Schema bootstrap: the home route reads both `reactions` and
 * `reaction_emoji_catalog` through the reactions loader (Ticket G,
 * branch 39). These tables live in `migrations/0003_reactions.sql`
 * and `migrations/0004_emoji_catalog.sql` and must exist before the
 * home renders. The inline SQL lives in
 * `tests/support/reactions-schema.ts` since Issue #487, so a second
 * suite can bootstrap the same tables without keeping a second
 * hand-maintained copy of the schema.
 *
 * The Better Auth schema is already applied by
 * `tests/setup/betterAuthSchema.ts`; access tables are not
 * queried on the home route's read path (only hit/count via the
 * external API), so they are intentionally NOT bootstrapped here.
 *
 * `REACTIONS_MIGRATIONS` MUST stay byte-identical to the
 * corresponding `migrations/*.sql` files — workerd cannot
 * `fs.readFile` them.
 *
 * Acceptance: /api/v1/db/ping returns 200 and the SELECT 1 row from
 * the D1 binding declared in `cloudflare.config.ts`.
 */
const D1 = () => env.DB;

beforeAll(async () => {
	await applyD1Migrations(D1(), REACTIONS_MIGRATIONS);
});

describe('D1 binding smoke', () => {
	it('probes the D1 binding during home SSR', async () => {
		const res = await SELF.fetch('https://example.com/');
		expect(res.status).toBe(200);
		// The rebuilt Home (Issue #1474, ported for #1479) no longer
		// renders the labelled system-status section, so the probe
		// result is not observable in the HTML the way the old status
		// tiles made it. The loader still awaits
		// `getHomeSystemStatus()` — which runs this same
		// `probeCloudflareHealth` D1 `SELECT 1` — during SSR; assert
		// the probe itself is healthy in this runtime instead of
		// pinning the retired tile markup.
		const statuses = await probeCloudflareHealth();
		expect(statuses.find((service) => service.id === 'd1')?.health).toBe('ok');
	});

	it('responds to /api/v1/db/ping with the binding result', async () => {
		const res = await SELF.fetch('https://example.com/api/v1/db/ping');
		expect(res.status).toBe(200);
		const body = (await res.json()) as { status: string; binding: string; one: number | null };
		expect(body.binding).toBe('d1');
		expect(body.status).toBe('ok');
		expect(body.one).toBe(1);
	});
});
