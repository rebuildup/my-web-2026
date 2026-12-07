/**
 * Public surface for the error-state components (Issue #501).
 *
 * `editorial` owns the visual language every failure surface speaks,
 * so routes import the three per-kind components from this barrel and
 * never reach into the contract module directly. The contract itself
 * is exported because the audit-facing declarations
 * (`ERROR_STATE_PUBLISHED_INFO`, `ERROR_STATE_WITHHELD_INFO`,
 * `ERROR_STATE_EXTERNAL_COMMUNICATIONS`) are read by the verification
 * report and by the tests.
 */

export { NotFoundState } from './NotFoundState.tsx';
export { ServiceUnavailableState } from './ServiceUnavailableState.tsx';

export { alternativesFor, errorStateDefinition, withheldDetailNeedles } from './rules/contract.ts';
