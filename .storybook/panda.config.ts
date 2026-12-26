import site from '../panda.config.ts';

// Keep story-only layouts out of every visitor's initial CSS.
export default { ...site, exclude: [] };
