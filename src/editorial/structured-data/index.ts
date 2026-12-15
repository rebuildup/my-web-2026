/**
 * Public surface for the structured-data module (Issue #422).
 *
 * Structured data is the machine-readable projection of facts a
 * public surface already publishes. It lives under `src/editorial/`
 * next to `navigation/` for the same reason `BreadcrumbJsonLd` lives
 * there: the JSON-LD document is chrome the surface owns, not a data
 * source. The fact sources stay with their obligations —
 * `src/about/**` for identity, `src/portfolio/**` for works — and
 * each one maps its own record onto the narrow structural inputs
 * this module accepts, so this module imports neither.
 */
export {
	canonicalUrl,
	PERSON_UNAPPROVED_PROPERTIES,
	ROUTE_COVERAGE,
} from './contract';
export { buildCreativeWorkNode, buildPersonNode } from './nodes';
export { CreativeWorkJsonLd, PersonJsonLd } from './Scripts';
export { validateStructuredData } from './validate';
export {
	type CreativeWorkFacts,
	type JsonLdNode,
	type PersonFacts,
} from './types';
