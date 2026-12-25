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
		// the status panel sits inside the hero band's aside, and the hero
		// itself sits INSIDE the main landmark (the h1 belongs to the page's
		// main region, so a landmark reader meets it)
		const mainStart = html.indexOf('<main');
		const heroStart = html.indexOf('commission-hero-title');
		const statusStart = html.indexOf('data-testid="commission-status"');
		expect(mainStart).toBeGreaterThanOrEqual(0);
		expect(heroStart).toBeGreaterThan(mainStart);
		expect(statusStart).toBeGreaterThan(heroStart);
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

	it('renders the migrated sections', () => {
		expect(html).toContain('依頼できる内容');
		expect(html).toContain('MV 制作');
		expect(html).toContain('依頼の流れ');
		expect(html).toContain('見積もりに必要な情報');
		expect(html).toContain('使用ソフトウェア');
		expect(html).toContain('連絡方法');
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

	it('names the three service domains in the entry sentence', () => {
		// Issue #1298 kept the scope up front so a suspended intake reads as
		// "this scope, paused" rather than a dead end; Issue #1568 carries
		// that job in the entry SENTENCE instead of three non-interactive
		// pills that repeated the same three names a line later.
		const entry = html.slice(0, html.indexOf('data-testid="commission-status"'));
		expect(entry).toContain('Web 開発');
		expect(entry).toContain('アプリケーション開発');
		expect(entry).toContain('映像制作');
		// …and the scope is rendered in full by the services section.
		expect(html).toContain('commission-services-heading');
	});

	it('routes contact to /contact and publishes no address', () => {
		expect(html).toContain('href="/contact"');
		expect(html).not.toMatch(/[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+\.[A-Za-z]{2,}/);
	});

	it('keeps the portfolio pointer for evaluating shipped work', () => {
		expect(html).toContain('href="/portfolio"');
	});
});
