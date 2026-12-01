import type { SystemStyleObject } from '../../../styled-system/types';

/**
 * Cover grade for Proposal C (the-venue): published covers render
 * under gallery light — a warm vitrine stock that clears toward
 * neutral colour when a piece is approached. Spread into a cover
 * `<img>`'s `css({ ... })` so every evidence surface shares the one
 * grade.
 */
export const coverGrade: SystemStyleObject = {
	filter: 'sepia(0.09) saturate(1.06) contrast(1.02)',
	transition: 'filter 200ms ease',
	_hover: { filter: 'sepia(0.02) saturate(1) contrast(1)' },
};
