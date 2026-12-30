/// <reference path="../../../node_modules/@cloudflare/vitest-plugin/types/cloudflare-test.d.ts" />
import { SELF } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { ABOUT_DATA } from '../../../src/about/profile/data.ts';
import { PROJECT_ROSTER } from '../../../src/home/now/data/roster.ts';

// Issue #316. The retained source narrative must name each project's work.
const pairings = [
	{ id: 'my-web-2026', subject: 'このサイト', work: ['作品とツール', '移しています'] },
	{
		id: 'tastile',
		subject: 'Tastile',
		work: ['予定', 'Web', 'Android', 'デスクトップ', 'サーバー', '開発しています'],
	},
	{
		id: 'after-effects',
		subject: 'After Effects',
		work: ['スクリプト', 'プラグイン', '拡張機能', '作っています'],
	},
	{
		id: 'ai-coding-agent',
		subject: 'AI エージェント',
		work: ['調査', '実装', '動作確認', '手順を記録しています'],
	},
] as const;

function unmatched(entries: readonly string[]) {
	return pairings
		.filter(({ subject, work }) => {
			const rows = entries.filter((entry) => entry.includes(subject));
			return (
				rows.length !== 1 ||
				!work.every((term) => rows[0]?.includes(term)) ||
				/休止|終了|未定|予定です|中止/.test(rows[0] ?? '')
			);
		})
		.map(({ id }) => id);
}

describe('current work in the Home roster, /now and /about', () => {
	it('requires a distinct narrative for every recorded project', () => {
		expect(PROJECT_ROSTER.length).toBeGreaterThan(0);
		expect(pairings.map(({ id }) => id).sort()).toEqual(PROJECT_ROSTER.map(({ id }) => id).sort());
		expect(unmatched(ABOUT_DATA.current)).toEqual([]);
	});

	it('rejects the name alone, unrelated work, inactive projects and duplicates', () => {
		for (const { subject, id } of pairings) {
			const others = ABOUT_DATA.current.filter((entry) => !entry.includes(subject));
			const active = ABOUT_DATA.current.find((entry) => entry.includes(subject));
			expect(active).toBeDefined();
			const unrelated = pairings.find((project) => project.id !== id)?.work.join(' ');
			for (const entry of [
				subject,
				`${subject} に関するページです。`,
				`${subject} ${unrelated}`,
				`${active}（休止中）`,
			]) {
				expect(unmatched([...others, entry])).toContain(id);
			}
			expect(unmatched([...ABOUT_DATA.current, subject])).toContain(id);
		}
	});

	it('withholds /now and does not serialize the source narrative on /about', async () => {
		const now = await SELF.fetch('https://rebuildup.dev/now', { redirect: 'manual' });
		expect(now.status).toBe(404);
		const hidden = await now.text();
		expect(hidden).not.toContain('data-project-id=');
		expect(hidden).not.toContain('href="https://rebuildup.dev/now"');
		const about = await SELF.fetch('https://rebuildup.dev/about');
		expect(about.status).toBe(200);
		const html = await about.text();
		expect(html).toContain(ABOUT_DATA.identity.lead);
		expect(html).not.toContain('about-section-current');
		for (const row of ABOUT_DATA.current) expect(html).not.toContain(row);
	}, 30000);
});
