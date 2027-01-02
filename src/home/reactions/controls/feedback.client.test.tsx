import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { HomeReactionMutationResult } from '../load';
import { ReactionsWidget } from '../widget';

const { add, remove } = vi.hoisted(() => ({
	add: vi.fn(),
	remove: vi.fn(),
}));

vi.mock('../load', () => ({
	addHomeReaction: add,
	removeHomeReaction: remove,
	withReactionDeadline: (_limit: number, work: (signal: AbortSignal) => Promise<unknown>) =>
		work(new AbortController().signal),
}));
vi.mock('emoji-picker-react', () => ({
	default: ({ onEmojiClick }: { onEmojiClick: (value: object) => void }) => (
		<button
			type="button"
			onClick={() => onEmojiClick({ emoji: '🎉', unified: '1f389', names: ['tada'] })}
		>
			Choose party
		</button>
	),
}));

afterEach(() => {
	cleanup();
	vi.resetAllMocks();
});

const chip = { kind: 'emoji' as const, value: 'tada' };
const target = 'contact';
function open(pressed: boolean, hasActor = true) {
	render(
		<ReactionsWidget
			data={{
				target_key: target,
				enabled: true,
				aggregates: [{ ...chip, count: 3 }],
				viewer_reactions: pressed ? [chip] : [],
				hasActor,
				catalog: [{ slug: chip.value, codepoint: '🎉', enabled: true }],
			}}
		/>,
	);
	return screen.getByRole('button', { name: /tada/ });
}

describe('visitor feedback on a page', () => {
	it('requires confirmation before an unknown visitor adds through a chip', async () => {
		add.mockResolvedValue({ ok: true, created: true });
		remove.mockResolvedValue({ ok: true, deleted: true });
		const button = open(false, false);
		button.focus();
		fireEvent.click(button);
		expect(add).not.toHaveBeenCalled();
		const dialog = screen.getByRole('dialog', { name: 'リアクションを追加しますか？' });
		expect(dialog.textContent).toContain('🎉');
		expect(screen.getByRole('link', { name: '記録について詳しく見る' }).getAttribute('href')).toBe(
			'/privacy#lifecycle-actor-cookie',
		);
		fireEvent.click(screen.getByRole('button', { name: 'やめる' }));
		expect(add).not.toHaveBeenCalled();
		expect(document.activeElement).toBe(button);
		fireEvent.click(button);
		fireEvent.click(screen.getByRole('button', { name: '🎉 を追加する' }));
		await waitFor(() => expect(button.getAttribute('aria-pressed')).toBe('true'));
		expect(add).toHaveBeenCalledTimes(1);
		fireEvent.click(button);
		await waitFor(() => expect(button.getAttribute('aria-pressed')).toBe('false'));
		fireEvent.click(button);
		await waitFor(() => expect(add).toHaveBeenCalledTimes(2));
		expect(screen.queryByRole('dialog', { name: 'リアクションを追加しますか？' })).toBeNull();
	});

	it('requires confirmation for a picker choice and Escape cancels without a request', async () => {
		open(false, false);
		const trigger = screen.getByRole('button', { name: 'リアクションを追加' });
		trigger.focus();
		fireEvent.click(trigger);
		const choice = await screen.findByRole('button', { name: 'Choose party' });
		choice.focus();
		fireEvent.click(choice);
		const dialog = screen.getByRole('dialog', { name: 'リアクションを追加しますか？' });
		expect(dialog.textContent).toContain('🎉');
		expect(add).not.toHaveBeenCalled();
		fireEvent(dialog, new Event('cancel', { bubbles: true, cancelable: true }));
		expect(screen.queryByRole('dialog', { name: 'リアクションを追加しますか？' })).toBeNull();
		expect(add).not.toHaveBeenCalled();
		expect(remove).not.toHaveBeenCalled();
		expect(document.activeElement).toBe(trigger);
	});

	it.each([false, true])(
		'keeps the confirmed state on a failed request, previously selected: %s',
		async (pressed) => {
			const operation = pressed ? remove : add;
			const other = pressed ? add : remove;
			let finish!: (result: HomeReactionMutationResult) => void;
			const pending = new Promise<HomeReactionMutationResult>((resolve) => {
				finish = resolve;
			});
			operation
				.mockReturnValueOnce(pending)
				.mockResolvedValueOnce(pressed ? { ok: true, deleted: true } : { ok: true, created: true });
			const button = open(pressed);
			fireEvent.click(button);
			fireEvent.click(button);
			expect(operation).toHaveBeenCalledTimes(1);
			expect(
				screen.getByText(pressed ? '🎉 を取り消しています…' : '🎉 を追加しています…'),
			).toBeTruthy();
			expect(button.textContent).toContain('3');
			expect(button.getAttribute('aria-pressed')).toBe(String(pressed));
			finish({ ok: false, reason: 'upstream_error' });
			const alert = await screen.findByRole('alert');
			expect(alert.textContent).toBe(
				pressed ? '🎉 の取り消しを確認できませんでした。' : '🎉 の追加を確認できませんでした。',
			);
			expect(
				screen.getByRole('button', { name: 'もう一度試す' }).getAttribute('aria-describedby'),
			).toBe(alert.id);
			expect(button.textContent).toContain('3');
			expect(button.getAttribute('aria-pressed')).toBe(String(pressed));
			expect(screen.getByRole('link', { name: 'Xで共有' }).getAttribute('href')).toContain(
				'/intent/tweet',
			);
			fireEvent.click(screen.getByRole('button', { name: 'もう一度試す' }));
			await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
			await waitFor(() => expect(button.getAttribute('aria-pressed')).toBe(String(!pressed)));
			expect(button.textContent).toContain(pressed ? '2' : '4');
			expect(
				screen.getByText(pressed ? '🎉 を取り消しました。' : '🎉 を追加しました。'),
			).toBeTruthy();
			expect(other).not.toHaveBeenCalled();
			expect(operation).toHaveBeenCalledTimes(2);
			for (const [request] of operation.mock.calls)
				expect(request.data).toMatchObject({ ...chip, target });
		},
	);

	it('can find and undo an earlier choice when all nine reactions are mine', async () => {
		const mine = Array.from({ length: 9 }, (_, index) => ({ ...chip, value: `test_${index}` }));
		remove.mockResolvedValueOnce({ ok: true, deleted: true });
		render(
			<ReactionsWidget
				data={{
					target_key: target,
					enabled: true,
					aggregates: mine.map((item) => ({ ...item, count: 1 })),
					viewer_reactions: mine,
					catalog: [],
				}}
			/>,
		);
		// Every recorded chip renders — no expand step hides the first.
		expect(screen.queryByRole('button', { name: /すべての反応/ })).toBeNull();
		const first = screen.getByRole('button', { name: /test_0/ });
		expect(first.getAttribute('aria-pressed')).toBe('true');
		first.focus();
		fireEvent.click(first);
		await waitFor(() => expect(screen.queryByRole('button', { name: /test_0/ })).toBeNull());
		expect(remove).toHaveBeenCalledWith(
			expect.objectContaining({ data: expect.objectContaining({ target, value: 'test_0' }) }),
		);
		expect(screen.getByRole('button', { name: 'リアクションを追加' })).toBe(document.activeElement);
		expect(screen.getByRole('button', { name: /test_8/ }).getAttribute('aria-pressed')).toBe(
			'true',
		);
	});

	it.each([true, false])(
		'only acknowledges the actual write after issuing a cookie, accepted: %s',
		async (accepts) => {
			const issued = { ok: false, reason: 'actor_issued' };
			add
				.mockResolvedValueOnce(issued)
				.mockResolvedValueOnce(accepts ? { ok: true, created: true } : issued);
			const button = open(false);
			fireEvent.click(button);
			await waitFor(() => expect(add).toHaveBeenCalledTimes(2));
			expect(add.mock.calls[0]).toEqual(add.mock.calls[1]);
			if (accepts) await screen.findByText('🎉 を追加しました。');
			else expect((await screen.findByRole('alert')).textContent).toContain('Cookie');
			expect(button.getAttribute('aria-pressed')).toBe(String(accepts));
			expect(button.textContent).toContain(accepts ? '4' : '3');
			expect(add).toHaveBeenCalledTimes(2);
		},
	);

	it('can share during an outage without showing a false zero', async () => {
		render(
			<ReactionsWidget
				data={{
					target_key: target,
					enabled: false,
					catalog: [],
					aggregates: [],
					viewer_reactions: [],
				}}
			/>,
		);
		expect(await screen.findByRole('link', { name: 'Xで共有' })).toBeTruthy();
		expect(screen.queryByText('このページを共有')).toBeNull();
		expect(screen.getByText('現在、リアクションを利用できません。')).toBeTruthy();
		expect(screen.queryByText(/まだ反応/)).toBeNull();
		expect(screen.queryByRole('button', { name: 'リアクションを追加' })).toBeNull();
	});

	it.each([
		['contact-page', 'このページを共有'],
		['portfolio-list', '表示中の一覧を共有'],
	])(
		'keeps %s sharing available behind an explicit disclosure during an outage',
		async (key, label) => {
			render(
				<ReactionsWidget
					data={{
						target_key: key,
						enabled: false,
						catalog: [],
						aggregates: [],
						viewer_reactions: [],
					}}
				/>,
			);
			const summary = screen.getByText(label);
			const details = summary.parentElement as HTMLDetailsElement;
			expect(details.open).toBe(false);
			expect(details.querySelector('a[aria-label="Xで共有"]')).toBeTruthy();
			fireEvent.click(summary);
			await waitFor(() => expect(details.open).toBe(true));
			const notice = '本人への連絡は上のプロフィールから。ここではページのURLを共有します。';
			if (key === 'contact-page') expect(screen.getByText(notice)).toBeTruthy();
			else expect(screen.queryByText(notice)).toBeNull();
			expect(await screen.findByRole('link', { name: 'Xで共有' })).toBeTruthy();
			expect(screen.getByText('現在、リアクションを利用できません。')).toBeTruthy();
		},
	);
});
