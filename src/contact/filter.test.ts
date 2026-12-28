import { describe, expect, it } from 'vitest';
import config from './channels.json' with { type: 'json' };
import { contactDescription, resolveContactProfiles } from './labels.ts';
import { ChannelsFileSchema, selectPublishedChannels } from './schema.ts';

const tech = { id: 'x-tech', purpose: 'technical', active: true } as const;
const design = { id: 'x-design', purpose: 'design', active: true } as const;
const profile = {
	id: 'x-tech',
	url: 'https://x.com/technical',
	description: '@technical',
	external: true,
};
const publish = (channels: unknown[]) =>
	selectPublishedChannels(ChannelsFileSchema.parse({ channels }).channels);

describe('contact publication (#1558)', () => {
	it('accepts the committed schema and drops file metadata', () => {
		const record = ChannelsFileSchema.parse(config);
		expect(record).toEqual({ channels: [tech, design] });
		expect(selectPublishedChannels(record.channels)).toEqual([
			{ id: tech.id, purpose: tech.purpose },
			{ id: design.id, purpose: design.purpose },
		]);
	});
	it('hides inactive channels and never adds a freshness clock', () => {
		const input = [{ ...tech, active: false }, design];
		expect(publish(input)).toEqual([{ id: design.id, purpose: design.purpose }]);
		expect(input[0]).toEqual({ ...tech, active: false });
	});
	it.each([
		{ ...tech, id: 'x-samuido' },
		{ ...tech, id: '../profile' },
		{ ...tech, id: 'linkedin' },
		{ ...tech, purpose: 'design' },
		{ ...design, purpose: 'technical' },
		{ ...tech, purpose: 'recruitment' },
		{ ...tech, purpose: 'commission-intake' },
		{ ...tech, purpose: undefined },
		{ ...tech, active: undefined },
		{ ...tech, active: 'true' },
		{ ...tech, handle: '@other' },
		{ ...tech, url: 'https://x.com/someone' },
		{ ...tech, url: 'mailto:user@example.org' },
		{ ...tech, verified_at: '2026-12-01' },
		{ ...tech, service: 'github' },
	])('rejects a malformed purpose or second address %j', (entry) => {
		expect(ChannelsFileSchema.safeParse({ channels: [entry] }).success).toBe(false);
	});
	it('rejects duplicate decisions', () => {
		expect(
			ChannelsFileSchema.safeParse({ channels: [tech, { ...tech, active: false }] }).success,
		).toBe(false);
	});
});

describe('directory projection', () => {
	const selected = publish([tech, design]);
	it('uses the active account only once and transfers no other data', () => {
		const observed = resolveContactProfiles(selected, [
			{ ...profile, external: true },
			{ ...profile, id: 'twitter' },
		]);
		expect(observed).toEqual([
			{ id: 'x-tech', purpose: 'technical', handle: profile.description, url: profile.url },
		]);
	});
	it('does not present one X account as two independent routes', () => {
		const repeated = {
			...profile,
			id: 'x-design',
			url: 'https://x.com/Technical',
			description: '@Technical',
		};
		expect(resolveContactProfiles(selected, [profile, repeated])).toEqual([]);
	});
	it('does not claim a contact option that is absent from the page', () => {
		const empty = contactDescription([]);
		expect(empty).not.toContain('X プロフィール');
		expect(empty).toContain('受付を休止');
		const only = contactDescription(resolveContactProfiles(selected, [profile]));
		expect(only).toContain('開発・技術');
		expect(only).not.toContain('映像');
	});
	it('cannot substitute an ambiguous profile or a different available purpose', () => {
		expect(resolveContactProfiles(selected, [profile, profile])).toEqual([]);
		expect(resolveContactProfiles(publish([design]), [profile])).toEqual([]);
		expect(resolveContactProfiles(publish([{ ...tech, active: false }]), [profile])).toEqual([]);
	});
	it.each([
		{ external: false },
		{ id: 'x-samuido' },
		{ description: '@someone' },
		{ description: '@technical/' },
		{ url: 'http://x.com/technical' },
		{ url: 'https://x.com.example.org/technical' },
		{ url: 'https://x.com@other.example/technical' },
		{ url: 'https://x.com/technical/status/1' },
		{ url: 'https://x.com/messages/compose' },
		{ url: 'https://x.com/technical?redirect=other' },
		{ url: 'https://x.com/technical#post' },
		{ url: 'javascript:alert(1)' },
		{ url: '/contact' },
	])('rejects an unexpected destination %j', (patch) => {
		expect(resolveContactProfiles(selected, [{ ...profile, ...patch }])).toEqual([]);
	});
});
