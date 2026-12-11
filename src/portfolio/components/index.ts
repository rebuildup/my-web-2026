/**
 * Public surface for portfolio UI components.
 *
 * Routes / server-fn handlers consume from this barrel so the
 * underlying files can move without changing import paths.
 */

export { PortfolioList } from './lists/Index.tsx';
export { PortfolioDetail } from './entry/PortfolioDetail.tsx';
