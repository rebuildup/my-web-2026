import { css } from '../../../styled-system/css';

/**
 * Issue #1364 — style literals shared across the proposal surfaces.
 *
 * Kept in one module so the same declaration is written once: the
 * C-7 duplicate-literal gate counts FILES, and three proposal files
 * repeating one literal reads as three independent decisions when it
 * is one.
 */

/** Closing-statement heading on the proposal home surfaces. */
export const proposalClosingTitle = css({
	margin: '0',
	fontFamily: 'heading',
	fontSize: { base: '2xl', lg: '3xl' },
	fontWeight: '700',
	lineHeight: '1.2',
});
