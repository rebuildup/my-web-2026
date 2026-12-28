import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { KEYBOARD_SOURCES, loadKeyboardPage } from '../index.ts';
import { KeyboardPage } from './KeyboardPage.tsx';

afterEach(cleanup);

it('shows the Windows Space action and lets visitors select the Onishi HUB layer', async () => {
	const data = await loadKeyboardPage(
		KEYBOARD_SOURCES,
		Date.parse(KEYBOARD_SOURCES.manifest.syncedAt),
	);
	expect(data.status).toBe('ready');
	const { container } = render(<KeyboardPage data={data} />);
	const platforms = screen.getByRole('tablist', { name: 'プラットフォーム' });
	fireEvent.click(within(platforms).getByRole('tab', { name: /Windows/ }));

	const layers = within(screen.getByRole('tablist', { name: 'Windows のレイヤー' }));
	expect(layers.getAllByRole('tab')).toHaveLength(13);
	expect(container.querySelectorAll('button[data-keyboard-key]')).toHaveLength(76);

	const space = container.querySelector('button[data-keyboard-key="Space"]');
	if (!space) throw new Error('Expected the Windows Space key');
	fireEvent.click(space);
	const detail = container.querySelector('[data-keyboard-detail]');
	expect(detail?.textContent).toContain('@spco');
	expect(detail?.textContent).toContain('HUB');
	expect(detail?.textContent).toContain('tap 170ms / hold 180ms');

	const hub = layers.getByRole('tab', { name: /^HUB（大西）/ });
	expect(hub.getAttribute('aria-selected')).toBe('false');
	fireEvent.click(hub);
	expect(hub.getAttribute('aria-selected')).toBe('true');
}, 15_000);
