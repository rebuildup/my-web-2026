import type { SystemStyleObject } from '../../../styled-system/types';

/**
 * Cover grade for Proposal A (poster-plate): published covers render
 * as ink plates — slightly pressed print stock (desaturated,
 * contrast-lifted) that resolves to full colour when the plate is
 * examined. Spread into a cover `<img>`'s `css({ ... })` so every
 * evidence surface shares the one grade.
 */
export const coverGrade: SystemStyleObject = {
	filter: 'saturate(0.88) contrast(1.04)',
	transition: 'filter 200ms ease',
	_hover: { filter: 'saturate(1) contrast(1)' },
};
