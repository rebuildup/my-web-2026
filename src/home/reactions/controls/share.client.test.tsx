import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PageShareRow } from './share';

afterEach(() => {
	cleanup();
	vi.restoreAllMocks();
});

describe('PageShareRow', () => {
	it('updates every service and the clipboard when the same route shows another result', async () => {
		const original = window.location.href;
		const write = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined);
		try {
			const { rerender } = render(<PageShareRow />);
			await screen.findByRole('link', { name: 'Xで共有' });
			window.history.pushState(null, '', '/portfolio?page=2#works');
			rerender(<PageShareRow />);
			const current = window.location.href;
			await waitFor(() => {
				const links = screen.getAllByRole('link');
				expect(links).toHaveLength(3);
				for (const link of links)
					expect(link.getAttribute('href')).toContain(encodeURIComponent(current));
			});
			fireEvent.click(screen.getByRole('button', { name: 'リンクをコピー' }));
			await screen.findByText('リンクをコピーしました');
			expect(write).toHaveBeenCalledWith(current);
		} finally {
			window.history.replaceState(null, '', original);
		}
	});
	it('shares the current page and reports a clipboard failure', async () => {
		const writeText = vi
			.spyOn(navigator.clipboard, 'writeText')
			.mockRejectedValue(new Error('denied'));
		render(<PageShareRow />);
		const link = await screen.findByRole('link', { name: 'Xで共有' });
		expect(link.getAttribute('href')).toContain(encodeURIComponent(window.location.href));
		expect(screen.getByRole('link', { name: 'Facebookで共有' })).toBeTruthy();
		expect(screen.getByRole('link', { name: 'LINEで共有' })).toBeTruthy();
		fireEvent.click(screen.getByRole('button', { name: 'リンクをコピー' }));
		await waitFor(() =>
			expect(screen.getByRole('alert').textContent).toContain('コピーできませんでした'),
		);
		expect(writeText).toHaveBeenCalledWith(window.location.href);
	});
});
