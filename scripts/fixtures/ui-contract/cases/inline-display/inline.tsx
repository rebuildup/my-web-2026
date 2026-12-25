/**
 * Fixture — an INLINE chip is not a section surface (Issue #1619).
 *
 * It carries a surface (`backgroundColor`) and block padding, which is the
 * shape C-1 flags, but its own `display: inline-block` means the padding
 * cannot contribute to a page beat. The gate must accept it.
 */
import { css } from '../../../../../styled-system/css';

export const chipClassName = css({
	display: 'inline-block',
	paddingBlock: '1',
	paddingInline: '2',
	backgroundColor: 'bg.subtle',
	fontFamily: 'mono',
	fontSize: 'sm',
});
