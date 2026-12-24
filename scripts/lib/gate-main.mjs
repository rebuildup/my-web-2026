/**
 * The exit-code contract every static a11y gate's `main()` implemented.
 *
 * Nine gates carried the same thirteen lines: call `collectEvidence()`, turn
 * the first thrown error into a message on stderr with exit 2 (a gate that
 * could not look must not report "clean"), print the summary to stderr when
 * there are violations and to stdout when there are none, and map
 * "any violation" to exit 1. That is the gate contract, not nine opinions, so
 * it lives here and the gates keep a one-line `main()`.
 */
export function runGate({ collectEvidence, renderGateSummary }) {
	let evidence;
	try {
		evidence = collectEvidence();
	} catch (error) {
		process.stderr.write(`cannot scan the repository: ${error.message}\n`);
		return 2;
	}
	const report = `${renderGateSummary(evidence)}\n`;
	if (evidence.violations.length > 0) process.stderr.write(report);
	else process.stdout.write(report);
	return evidence.violations.length === 0 ? 0 : 1;
}
