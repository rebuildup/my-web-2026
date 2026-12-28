import { useState } from 'react';
import { css } from '../../../../../styled-system/css';
import { Button } from '../../../../editorial/primitives/controls/Button.tsx';
import { Stack } from '../../../../editorial/primitives/layout/Flow.tsx';
import { bodySansMdReset } from '../../../../editorial/primitives/type/shared-styles.ts';
import { PickerModal } from '../../../../home/reactions/widget.tsx';

export function ReactionPicker() {
	const [open, setOpen] = useState(false);
	const [selection, setSelection] = useState('');

	return (
		<Stack gap="3" className={css({ marginBlockStart: '8' })}>
			<h3
				className={css({ margin: '0', fontFamily: 'heading', fontSize: 'lg', fontWeight: '700' })}
			>
				リアクションの見本
			</h3>
			<p className={css(bodySansMdReset)}>
				絵文字を選ぶと、ここにだけ表示されます。ページへの反応としては送信されません。選ばずに閉じるには
				Esc キーを押します。
			</p>
			<div>
				<Button
					variant="secondary"
					data-testid="design-system-reaction-picker-open"
					onClick={() => setOpen(true)}
				>
					絵文字を試す
				</Button>
			</div>
			<output className={css(bodySansMdReset)}>
				{selection ? `選んだ絵文字：${selection}` : 'まだ選んでいません。'}
			</output>
			<PickerModal
				open={open}
				onClose={() => setOpen(false)}
				onSelect={({ emoji }) => setSelection(emoji)}
			/>
		</Stack>
	);
}
