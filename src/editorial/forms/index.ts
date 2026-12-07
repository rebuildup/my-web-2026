/**
 * Editorial form primitives (Issue #404).
 *
 * One import surface for the form-field contract and the components
 * that implement it. The obligation stays `editorial`: these are the
 * shipped visual + association language for a form, in the same way
 * `primitives/` is the shipped language for containers and headings,
 * and every consumer (`admin/`, `routes/`, …) reaches them through
 * this boundary rather than through `http/` or a peer obligation.
 */

export { ErrorSummary } from './ErrorSummary.tsx';
export { FileField, TextField } from './Field.tsx';
