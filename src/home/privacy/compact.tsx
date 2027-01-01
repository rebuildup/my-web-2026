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
	const title = useId();
	const description = useId();
	useEffect(() => {
		const element = dialog.current;
		const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
		if (!element) return;
		element.showModal();
		return () => {
			const restorePrevious = element.contains(document.activeElement);
			if (element.open) element.close();
			if (restorePrevious && previous?.isConnected) previous.focus({ preventScroll: true });
		};
	}, []);
	const cancel = () => {
		if (dialog.current?.open) dialog.current.close();
		onCancel();
	};
	return (
		<dialog
			ref={dialog}
			aria-labelledby={title}
			aria-describedby={description}
			onCancel={(event) => {
				event.preventDefault();
				cancel();
			}}
			className={css({
				margin: 'auto',
				maxWidth: 'min(28rem, calc(100% - 2rem))',
				maxHeight: '80dvh',
				overflowY: 'auto',
				padding: '5',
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
			<h2 id={title}>リアクションを追加しますか？</h2>
			<p id={description}>{REACTION_STORAGE.message}</p>
			<a href={REACTION_STORAGE.href}>記録について詳しく見る</a>
			<div className={css({ display: 'flex', flexWrap: 'wrap', gap: '2', marginBlockStart: '4' })}>
				<Button type="button" aria-label={`${glyph} を追加する`} onClick={onConfirm}>
					<span aria-hidden="true">{glyph} </span>追加する
				</Button>
				<Button type="button" variant="secondary" onClick={cancel}>
					やめる
				</Button>
			</div>
		</dialog>
	);
}
