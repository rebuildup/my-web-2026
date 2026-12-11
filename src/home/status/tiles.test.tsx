import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { SystemService, SystemServiceHealth, SystemServiceStatus } from './health.ts';
import { HEALTH_LABEL, UNOBSERVED_DETAIL } from './health.ts';
import { INCIDENT_TRACKER_URL } from './incidents.ts';
import { StatusTiles } from './tiles.tsx';

/**
 * StatusTiles — SSR smoke tests. Pure-render, no DOM.
 *
 * The observed-at line is the section's only instant, and it is the
 * surface Issue #430 moves onto the home format adapter: the same
 * snapshot has to read per locale, and it has to name the time zone
 * it was read in. The zone label is asserted against `Intl` itself
 * rather than a hard-coded abbreviation, because the short zone name
 * is CLDR data (`UTC`, `GMT+9`, `JST`, …) and changes between ICU
 * releases.
 *
 * The section body is unchanged by this ticket: the service rows,
 * their bindings, and the health badges are asserted here so a
 * locale change cannot quietly alter the operational readout.
 *
 * Issue #411 adds the last block: the health badge must stay
 * separable when hue is removed. `ok` used to be the only accented
 * pill and both failure states shared one neutral fill, so in
 * greyscale the three states were three identical rounded
 * rectangles. The tests assert the two channels that survive
 * greyscale — a distinct mark per health, and the existing word —
 * and that the mark is decorative. The geometry behind each kind is
 * pinned separately in `src/editorial/primitives/feedback/StateMark.test.tsx`;
 * the assertions below can only see which kind a badge asked for, not
 * what that kind draws.
 *
 * Issue #502 adds the distinction between a FAILED read and a
 * MISSING one. A service with no entry in the snapshot used to fall
 * back to `unreachable`, so a measurement gap and a failed probe
 * rendered the same word and the same cross. The absence is now
 * `unobserved`, with its own label, its own silhouette and a detail
 * that states the absence instead of implying a fault. The last
 * block of this file pins the known-incident list: an empty list
 * renders "no incidents recorded", a record renders its link, and a
 * record whose reference cannot be verified is withheld rather than
 * rendered.
 */

const OBSERVED_AT = '2026-01-05T09:00:00.000Z';

const services: readonly SystemService[] = [
	{
		id: 'external-boundary',
		label: 'External boundary',
		binding: 'Hono',
		description: 'Public REST endpoints at /api/v1/*.',
	},
	{
		id: 'd1',
		label: 'Internal data',
		binding: 'D1',
		description: 'Structured content queried via createServerFn.',
	},
];

const statuses: readonly SystemServiceStatus[] = [
	{ id: 'external-boundary', health: 'ok', detail: 'external HTTP boundary endpoints mounted' },
	{ id: 'd1', health: 'degraded', detail: 'empty result set' },
];

/** The short time-zone label `Intl` produces for a zone in a locale. */
function zoneLabel(locale: string, timeZone: string): string {
	const parts = new Intl.DateTimeFormat(locale, { timeZone, timeZoneName: 'short' }).formatToParts(
		new Date(OBSERVED_AT),
	);
	return parts.find((part) => part.type === 'timeZoneName')?.value ?? timeZone;
}

describe('StatusTiles', () => {
	it('renders one row per service with its binding and health', () => {
		const html = renderToStaticMarkup(
			<StatusTiles services={services} statuses={statuses} observedAt={OBSERVED_AT} />,
		);
		expect(html).toContain('External boundary');
		expect(html).toContain('Hono');
		expect(html).toContain('Internal data');
		expect(html).toContain('D1');
		expect(html).toContain('reachable');
		expect(html).toContain('degraded');
	});

	it('renders the observed-at instant in UTC by default', () => {
		const html = renderToStaticMarkup(
			<StatusTiles services={services} statuses={statuses} observedAt={OBSERVED_AT} />,
		);
		expect(html).toContain('observed at');
		expect(html).toContain('Jan 5, 2026');
		expect(html).toContain(zoneLabel('en', 'UTC'));
	});

	it('reads the same instant per locale', () => {
		const en = renderToStaticMarkup(
			<StatusTiles services={services} statuses={statuses} observedAt={OBSERVED_AT} locale="en" />,
		);
		const ja = renderToStaticMarkup(
			<StatusTiles services={services} statuses={statuses} observedAt={OBSERVED_AT} locale="ja" />,
		);
		const ko = renderToStaticMarkup(
			<StatusTiles services={services} statuses={statuses} observedAt={OBSERVED_AT} locale="ko" />,
		);
		expect(en).toContain('Jan 5, 2026');
		expect(ja).toContain('2026/01/05');
		expect(ko).toContain('2026. 1. 5.');
		// Every locale names the zone the instant was read in.
		expect(en).toContain(zoneLabel('en', 'UTC'));
		expect(ja).toContain(zoneLabel('ja', 'UTC'));
		expect(ko).toContain(zoneLabel('ko', 'UTC'));
	});

	it('names the time zone the snapshot was read in', () => {
		const utc = renderToStaticMarkup(
			<StatusTiles services={services} statuses={statuses} observedAt={OBSERVED_AT} />,
		);
		const tokyo = renderToStaticMarkup(
			<StatusTiles
				services={services}
				statuses={statuses}
				observedAt={OBSERVED_AT}
				timeZone="Asia/Tokyo"
			/>,
		);
		expect(tokyo).toContain(zoneLabel('en', 'Asia/Tokyo'));
		expect(tokyo).not.toBe(utc);
		// 09:00 UTC is 18:00 in Tokyo — a different clock reading of
		// the same instant.
		expect(tokyo).toContain('6:00 PM');
	});

	describe('health is never encoded by fill alone (Issue #411)', () => {
		const allHealths: readonly SystemServiceHealth[] = [
			'ok',
			'degraded',
			'unreachable',
			'unobserved',
		];
		const oneService: readonly SystemService[] = [
			{ id: 'd1', label: 'Internal data', binding: 'D1', description: 'Internal data.' },
		];

		it('gives every health its own silhouette', () => {
			const rendered = allHealths.map((health) =>
				renderToStaticMarkup(
					<StatusTiles
						services={oneService}
						statuses={[{ id: 'd1', health }]}
						observedAt={OBSERVED_AT}
					/>,
				),
			);
			// One mark kind per health, and no two share it, so no two
			// badges are asking the vocabulary for the same shape. The
			// geometry itself is `StateMark.test.tsx`'s property to
			// keep.
			const marks = rendered.map((html) => html.match(/data-state-mark="([^"]+)"/)?.[1]);
			expect(marks).toEqual([...allHealths]);
			expect(new Set(marks).size).toBe(allHealths.length);
		});

		it('keeps the word beside the silhouette', () => {
			for (const health of allHealths) {
				const html = renderToStaticMarkup(
					<StatusTiles
						services={oneService}
						statuses={[{ id: 'd1', health }]}
						observedAt={OBSERVED_AT}
					/>,
				);
				expect(html).toContain(`data-state-mark="${health}"`);
				expect(html).toContain(HEALTH_LABEL[health]);
			}
		});

		it('keeps the silhouette decorative so the word stays the accessible name', () => {
			const html = renderToStaticMarkup(
				<StatusTiles services={services} statuses={statuses} observedAt={OBSERVED_AT} />,
			);
			expect(html).toContain('<span aria-hidden="true" data-state-mark="ok"');
			expect(html).toContain('<span aria-hidden="true" data-state-mark="degraded"');
		});

		it('separates a missing read from a failed read (Issue #502)', () => {
			// The empty snapshot is a real state: a service whose probe
			// returned nothing must not look healthy, and it must not
			// look BROKEN either. Before Issue #502 this row fell back
			// to `unreachable`, so a measurement gap was published as a
			// fault.
			const html = renderToStaticMarkup(
				<StatusTiles services={services} statuses={[]} observedAt={OBSERVED_AT} />,
			);
			expect(html).toContain('data-state-mark="unobserved"');
			expect(html).toContain(HEALTH_LABEL.unobserved);
			// The failure state is NOT what an absent reading renders.
			expect(html).not.toContain('data-state-mark="unreachable"');
			expect(html).not.toContain(HEALTH_LABEL.unreachable);
			// And the detail states the absence, not a fault.
			expect(html).toContain(UNOBSERVED_DETAIL);
		});

		it('keeps a failed read on the failure state', () => {
			// One service, one reading. The failed read renders as the
			// failure state and NOT as the absence state.
			const html = renderToStaticMarkup(
				<StatusTiles
					services={services.filter((service) => service.id === 'd1')}
					statuses={[{ id: 'd1', health: 'unreachable' }]}
					observedAt={OBSERVED_AT}
				/>,
			);
			expect(html).toContain('data-state-mark="unreachable"');
			expect(html).toContain(HEALTH_LABEL.unreachable);
			expect(html).not.toContain('data-state-mark="unobserved"');
			expect(html).not.toContain(UNOBSERVED_DETAIL);
		});
	});

	describe('known incidents (Issue #502)', () => {
		it('states that no incidents are recorded when the list is empty', () => {
			const html = renderToStaticMarkup(
				<StatusTiles services={services} statuses={statuses} observedAt={OBSERVED_AT} />,
			);
			expect(html).toContain('既知の障害');
			expect(html).toContain('記録された障害はありません');
			// The link target has to be a URL that really exists: the
			// canonical public issue tracker of this repository.
			expect(html).toContain(INCIDENT_TRACKER_URL);
		});

		it('renders a published record with its public reference', () => {
			const html = renderToStaticMarkup(
				<StatusTiles
					services={services}
					statuses={statuses}
					observedAt={OBSERVED_AT}
					incidents={[
						{
							id: 'sample',
							title: 'Sample incident',
							occurredAt: '2026-01-05',
							summary: 'A sample record used by the verification surface.',
							reference: 'https://github.com/rebuildup/my-web-2026/issues/1',
						},
					]}
				/>,
			);
			expect(html).toContain('Sample incident');
			expect(html).toContain('2026-01-05');
			expect(html).toContain('https://github.com/rebuildup/my-web-2026/issues/1');
		});

		it('withholds a record whose reference cannot be verified', () => {
			// Fail-closed: an unverified reference is not rendered, and
			// the surface does not claim that there were no incidents.
			const html = renderToStaticMarkup(
				<StatusTiles
					services={services}
					statuses={statuses}
					observedAt={OBSERVED_AT}
					incidents={[
						{
							id: 'sample',
							title: 'Unverified incident',
							occurredAt: '2026-01-05',
							summary: 'A record pointing at a URL that does not exist.',
							reference: 'https://example.invalid/status',
						},
					]}
				/>,
			);
			expect(html).not.toContain('Unverified incident');
			expect(html).not.toContain('example.invalid');
			expect(html).toContain('障害記録は公開できません');
			expect(html).not.toContain('記録された障害はありません');
		});
	});
});
