/**
 * Fixture — the SAME shape on a block-level box stays a C-1 violation
 * (Issue #1619): a block surface with its own block padding is deciding a
 * section's vertical rhythm outside PageSection.
 */
import { css } from '../../../../../styled-system/css';

export const bandClassName = css({
	paddingBlock: '6',
	backgroundColor: 'bg.subtle',
});
