/**
 * Common module exports for github-readme-stats-fast.
 *
 * Note: Both core.ts and Card.ts export a CardColors interface with
 * different shapes. We explicitly re-export to avoid the conflict.
 * Card.ts uses its own CardColors; other modules use core' CardColors.
 */

export * from './core';
export {
	Card,
	type CardOptions,
	type CardColors as CardCardColors,
} from './Card';
export * from './icons';
export * from './I18n';
export * from './caching/microCache';
export * from './caching/svgCache';
export * from './normalizeparam';
export * from './retryer';
export * from './blacklist';