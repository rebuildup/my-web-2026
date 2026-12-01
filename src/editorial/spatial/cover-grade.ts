import type { SystemStyleObject } from '../../../styled-system/types';

/**
 * Cover grade for Proposal B (field-ledger): published covers render
 * as archival field records — cool, desaturated stock that sharpens
 * toward full colour on inspection. Spread into a cover `<img>`'s
 * `css({ ... })` so every evidence surface shares the one grade.
 */
export const coverGrade: SystemStyleObject = {
	filter: 'saturate(0.72) contrast(1.03)',
	transition: 'filter 200ms ease',
	_hover: { filter: 'saturate(0.95) contrast(1)' },
};
