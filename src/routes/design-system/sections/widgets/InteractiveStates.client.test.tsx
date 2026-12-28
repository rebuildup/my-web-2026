import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import { DesignSystemPage } from '../../Page.tsx';
import { InteractiveStates } from './InteractiveStates.tsx';
import { ReactionPicker } from './ReactionPicker.tsx';

vi.mock('../../../../home/reactions/widget.tsx', () => ({
	PickerModal: ({
		open,
		onSelect,
		onClose,
	}: {
		open: boolean;
		onSelect: (selected: { emoji: string }) => void;
		onClose: () => void;
	}) =>
		open ? (
			<button
				type="button"
				onClick={() => {
					onSelect({ emoji: '✨' });
					onClose();
				}}
			>
				✨
			</button>
		) : null,
}));

afterEach(cleanup);

it('gives every chapter one fragment destination within the main landmark', () => {
	const template = document.createElement('template');
	template.innerHTML = renderToStaticMarkup(
		<DesignSystemPage
			tokenData={{
				families: [],
				ledger: [],
				monoRoles: [],
				onColourHex: '#101012',
				onColourInverseHex: '#f5f5f6',
			}}
		/>,
	);
	const main = template.content.querySelector('main');
	expect(main?.querySelector('h1')?.textContent).toBe('Design System');
	const links = [...(main?.querySelectorAll('nav[aria-label="このページの目次"] a') ?? [])];
	expect(links).toHaveLength(11);
	const hrefs = links.map((link) => link.getAttribute('href'));
	expect(new Set(hrefs).size).toBe(11);
	for (const href of hrefs) {
		expect(href).toMatch(/^#[a-z-]+$/);
		expect(main?.querySelectorAll(`[id="${href?.slice(1)}"]`)).toHaveLength(1);
	}
});

it('uses real links and keeps emoji selection in the sample', () => {
	const { container } = render(
		<>
			<InteractiveStates />
			<ReactionPicker />
		</>,
	);
	const actions = screen.getAllByRole('link');
	expect(actions).toHaveLength(3);
	expect(container.querySelectorAll('a')).toHaveLength(3);
	for (const [name, href] of [
		['用件別の連絡先', '/contact'],
		['活動記録を見る', '/activity'],
		['このサイトの技術構成', '/stack'],
	]) {
		expect(screen.getByRole('link', { name }).getAttribute('href')).toBe(href);
	}

	const status = screen.getByRole('status');
	expect(status.textContent).toBe('まだ選んでいません。');
	const trigger = screen.getByRole('button', { name: '絵文字を試す' });
	expect(container.querySelectorAll('button')).toHaveLength(1);
	fireEvent.click(trigger);
	fireEvent.click(screen.getByRole('button', { name: '✨' }));
	expect(status.textContent).toBe('選んだ絵文字：✨');
	expect(screen.queryByRole('button', { name: '✨' })).toBeNull();
});
