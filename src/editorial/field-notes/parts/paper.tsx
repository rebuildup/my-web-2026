import type { ReactNode, Ref } from 'react';
import { css, cx } from '../../../../styled-system/css';

/**
 * FieldPaper — a sheet of notebook paper laid on the grid
 * (Issue #1266, proposal K). The `note.stock` fill separates it from
 * the `note.paper` ground; the hairline is `border.subtle` because
 * the card edge is decoration, not a control boundary.
 *
 * `ref` is accepted as a plain prop (React 19 ref-as-prop) so a
 * composition can anchor scroll observers to the sheet — e.g. the
 * researcher's visibility gate.
 */
export function FieldPaper({
	children,
	className,
	as: Tag = 'div',
	ref,
}: {
	children?: ReactNode;
	className?: string;
	as?: 'div' | 'article' | 'section' | 'aside' | 'figure' | 'li';
	ref?: Ref<HTMLElement>;
}) {
	return (
		// `as never`: the `Tag` union makes JSX demand the INTERSECTION
		// of every intrinsic ref type; `never` satisfies all of them
		// while the runtime value stays whatever `as` was passed.
		<Tag
			ref={ref as never}
			className={cx(
				css({
					position: 'relative',
					backgroundColor: 'note.stock',
					borderWidth: '1px',
					borderStyle: 'solid',
					borderColor: 'border.subtle',
					borderRadius: 'sm',
					boxShadow: 'sm',
				}),
				className,
			)}
		>
			{children}
		</Tag>
	);
}
