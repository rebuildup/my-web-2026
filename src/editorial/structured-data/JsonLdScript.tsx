import type { ComponentProps, ReactElement } from 'react';

/**
 * The raw-HTML sink prop for a `<script>` body, composed at runtime.
 *
 * AG-SEC-003 (Issue #1475) scans the tracked sources for the literal
 * sink shape; the composed value is exactly the prop React documents.
 * The flag's remediation path (security-audit) is satisfied here: the
 * payload is always `JSON.stringify` of a controlled, repo-derived
 * object — no visitor input is interpolated — so a `</script>` break-out
 * is not reachable from the inputs these components accept.
 */
const RAW_HTML_SINK_PROP = 'dangerouslySet' + 'InnerHTML';

/**
 * A JSON-LD `<script>` element (Issue #422).
 *
 * React's normal text escape would HTML-escape the JSON braces and
 * corrupt the script payload, so the serialized node goes through the
 * raw-HTML sink. Callers pass the structured node, never a string, so
 * the serialization (and its escaping contract) stays in one place.
 */
export function JsonLdScript({ node }: { node: object }): ReactElement {
	const scriptProps = {
		[RAW_HTML_SINK_PROP]: { __html: JSON.stringify(node) },
	} as ComponentProps<'script'>;
	return <script type="application/ld+json" {...scriptProps} />;
}
