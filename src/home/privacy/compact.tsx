import { useEffect, useId, useRef } from 'react';
import { css } from '../../../styled-system/css';
import { Button } from '../../editorial/primitives/controls/Button.tsx';
import { REACTION_STORAGE } from '../../privacy/compact-notice.ts';

export function ReactionStorageConfirmation({
	glyph,
	onConfirm,
	onCancel,
}: { glyph: string; onConfirm: () => void; onCancel: () => void }) {
	const dialog = useRef<HTMLDialogElement>(null);
	const heading = useRef<HTMLHeadingElement>(null);
	const title = useId();
	const description = useId();
	useEffect(() => {
		const element = dialog.current;
		const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
		if (!element) return;
		element.showModal();
		heading.current?.focus({ preventScroll: true });
		element.scrollTop = 0;
		return () => {
			const restorePrevious = element.contains(document.activeElement);
			if (element.open) element.close();
			if (restorePrevious && previous?.isConnected) previous.focus({ preventScroll: true });
		};
	}, []);
	const finish = (action: () => void) => {
		if (dialog.current?.open) dialog.current.close();
		action();
	};
	return (
		<dialog
			ref={dialog}
			aria-labelledby={title}
			aria-describedby={description}
			onCancel={(event) => {
				event.preventDefault();
				finish(onCancel);
			}}
			className={css({
				margin: 'auto',
				maxWidth: 'min(28rem, calc(100% - 24px))',
				maxHeight: '80dvh',
				overflowY: 'auto',
				padding: 'min(5vw, 1.25rem)',
				borderRadius: 'md',
				borderWidth: '1px',
				borderStyle: 'solid',
				borderColor: 'border.subtle',
				backgroundColor: 'bg.surface',
				color: 'text.default',
				overflowWrap: 'anywhere',
				'&::backdrop': { backgroundColor: 'bg.scrim' },
			})}
		>
			<h2 ref={heading} id={title} tabIndex={-1}>
				リアクションを追加しますか？
			</h2>
			<p id={description}>{REACTION_STORAGE.message}</p>
			<a href={REACTION_STORAGE.href}>記録について詳しく見る</a>
			<div className={css({ display: 'flex', flexWrap: 'wrap', gap: '2', marginBlockStart: '4' })}>
				<Button type="button" aria-label={`${glyph} を追加する`} onClick={() => finish(onConfirm)}>
					<span aria-hidden="true">{glyph} </span>追加する
				</Button>
				<Button type="button" variant="secondary" onClick={() => finish(onCancel)}>
					やめる
				</Button>
			</div>
		</dialog>
	);
}
