import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
	COMMISSION_REQUIREMENTS,
	COMMISSION_SERVICE_GROUPS,
	COMMISSION_SOFTWARE,
	COMMISSION_STEPS,
} from './logic.ts';
import { CommissionPage } from './page.tsx';

/**
 * `/commission` page composition contract (Issue #390; Home-tone
 * rework per #1568, parked intake per #368 / #369).
 *
 * The page's protagonist is the intake status: it renders in the
 * hero band. These assertions pin the paused state, that no intake
 * affordance (form / price / calculator) exists, and that the
 * migrated informational sections are present.
 */

describe('commission data', () => {
	it('declares the two service groups the 2025 pages published', () => {
		expect(COMMISSION_SERVICE_GROUPS.map((g) => g.id)).toEqual(['development', 'video']);
	});

	it('keeps the six-step request flow', () => {
		expect(COMMISSION_STEPS.map((s) => s.step)).toEqual([1, 2, 3, 4, 5, 6]);
	});

	it('carries no price-shaped literal anywhere in the inventory', () => {
		const serialised = JSON.stringify({
			COMMISSION_SERVICE_GROUPS,
			COMMISSION_STEPS,
			COMMISSION_REQUIREMENTS,
			COMMISSION_SOFTWARE,
		});
		expect(serialised).not.toMatch(/[¥￥]\s?[\d,]+/);
		expect(serialised).not.toMatch(/\d+\s*円/);
	});
});

describe('CommissionPage', () => {
	const html = renderToStaticMarkup(<CommissionPage />);

	it('renders one h1 naming the page bilingually', () => {
		expect(html.match(/<h1[\s>]/g)).toHaveLength(1);
		expect(html).toContain('制作依頼');
		expect(html).toContain('Commission');
	});

	it('renders the parked status notice as the hero protagonist', () => {
		expect(html).toContain('現在、制作依頼の受付は休止しています');
		expect(html).toContain('data-testid="commission-status"');
		// the status panel sits inside the hero band's aside
		const heroStart = html.indexOf('commission-hero-title');
		const statusStart = html.indexOf('data-testid="commission-status"');
		const mainStart = html.indexOf('<main');
		expect(statusStart).toBeGreaterThan(heroStart);
		expect(mainStart).toBeGreaterThanOrEqual(0);
		expect(heroStart).toBeGreaterThan(mainStart);
		expect(statusStart).toBeLessThan(html.indexOf('</section>', heroStart));
	});

	it('renders no form and no input affordance', () => {
		expect(html).not.toContain('<form');
		expect(html).not.toContain('<input');
		expect(html).not.toContain('<select');
		expect(html).not.toContain('<textarea');
	});

	it('states that pricing is not published', () => {
		expect(html).toContain('料金は公開していません');
	});

	it('shows examples without offering intake in the services section', () => {
		const services =
			html.match(
				/<section[^>]*aria-labelledby="commission-services-heading"[^>]*>.*?<\/section>/s,
			)?.[0] ?? '';
		expect(services).toContain('制作分野と作例');
		expect(services).toContain('現在、新しい制作依頼は受け付けていません。');
		expect(services).toContain('MV 制作');
		expect(services).toMatch(/<a[^>]*href="\/portfolio"[^>]*>作品一覧を見る<\/a>/);
		expect(services).not.toContain('href="/contact"');
		expect(html).not.toMatch(/受け付けられ|依頼できる|でお知らせします/);
	});

	it('makes process and estimate requirements conditional on reopening', () => {
		expect(html).toContain('受付再開後の依頼の流れ');
		expect(html).toContain('以下は再開した場合の進め方です。');
		expect(html).toContain('受付再開後に制作内容を相談');
		expect(html).toContain('受付再開後の見積もりに必要な情報');
		expect(html).toContain('現在は依頼内容や資料を送る必要はありません。');
		expect(html).toContain('使用ソフトウェア');
	});

	it('renders the process steps as one timeline with nodes', () => {
		expect(html).toContain('data-testid="commission-steps"');
		// the steps themselves carry no status mark — the timeline is
		// numbered nodes + text (the degraded mark lives in the hero only)
		const section = html.slice(
			html.indexOf('data-testid="commission-steps"'),
			html.indexOf('commission-requirements-heading'),
		);
		expect(section).not.toContain('data-state-mark');
		// six numbered nodes, one per step
		const nodes = section.match(/<span aria-hidden="true"[^>]*>\d+<\/span>/g) ?? [];
		expect(nodes.length).toBe(COMMISSION_STEPS.length);
	});

	it('names the three service domains in the hero', () => {
		expect(html).toContain('Web 開発');
		expect(html).toContain('アプリケーション開発');
		expect(html).toContain('映像制作');
	});

	it('offers only one contact link, explicitly for non-commission inquiries', () => {
		const closing =
			html.match(
				/<section[^>]*aria-labelledby="commission-contact-heading"[^>]*>.*?<\/section>/s,
			)?.[0] ?? '';
		expect(closing).toContain('連絡方法');
		const links = closing.match(/<a\b[^>]*>.*?<\/a>/gs) ?? [];
		expect(links).toHaveLength(1);
		expect(links[0]).toContain('href="/contact"');
		expect(links[0]).toContain('aria-label="制作依頼以外のお問い合わせ"');
		expect(closing).toContain(
			'制作依頼は休止中です。料金は公開していません。通話には対応していません。',
		);
		expect(html.match(/href="\/contact"/g) ?? []).toHaveLength(1);
		expect(html).not.toMatch(/[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+\.[A-Za-z]{2,}/);
	});

	it('links from the paused status to the portfolio', () => {
		expect(html).toMatch(/<a[^>]*href="\/portfolio"[^>]*>制作実績を見る<\/a>/);
	});
});
