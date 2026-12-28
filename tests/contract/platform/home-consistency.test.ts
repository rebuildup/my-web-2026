/// <reference path="../../../node_modules/@cloudflare/vitest-plugin/types/cloudflare-test.d.ts" />
import { SELF } from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import { ABOUT_DATA } from '../../../src/about/profile/data.ts';
import { PROJECT_ROSTER } from '../../../src/home/now/data/roster.ts';

// Issue #316. The Home roster is published in full on /now. Match the
// subject AND its work in one visible /about item. A repository id in a
// title, another section or the hydration object cannot establish this.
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

async function renderedRows(path: string, selector: string) {
	const rows: { id: string | null; text: string }[] = [];
	const response = await SELF.fetch(`https://rebuildup.dev${path}`);
	expect(response.status).toBe(200);
	await new HTMLRewriter()
		.on(selector, {
			element(el) {
				rows.push({ id: el.getAttribute('data-project-id'), text: '' });
			},
			text(chunk) {
				const row = rows.at(-1);
				if (row) row.text += chunk.text;
			},
		})
		.transform(response)
		.text();
	return rows;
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

	it('shows the work inside the right sections of both documents', async () => {
		const about = await renderedRows(
			'/about',
			'section[aria-labelledby="about-section-current"] li',
		);
		expect(about.map((row) => row.text.trim())).toEqual(ABOUT_DATA.current);
		expect(unmatched(about.map((row) => row.text))).toEqual([]);
		const now = await renderedRows('/now', '[data-project-id]');
		for (const project of PROJECT_ROSTER) {
			const rows = now.filter((row) => row.id === project.id);
			expect(rows, project.id).toHaveLength(1);
			expect(rows[0]?.text).toContain(project.name);
			expect(rows[0]?.text).toContain(project.statusJa);
		}
	}, 30000);
});
