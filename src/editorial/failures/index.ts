/**
 * Public surface for the error-state components (Issue #501).
 *
 * `editorial` owns the visual language every failure surface speaks,
 * so routes import the per-kind components from this barrel and
 * never reach into the contract module directly.
 */
export { NotFoundState } from './NotFoundState';
export { ServiceUnavailableState } from './ServiceUnavailableState';
export {
	alternativesFor,
	errorStateDefinition,
	withheldDetailNeedles,
} from './contract';
