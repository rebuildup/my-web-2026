/**
 * The one "is this a JSON object" predicate for the operator scripts
 * (Issue #1621).
 *
 * Four readers of committed JSON — the dependency-advisory gate, the
 * project-introduction snapshot reader, the release-rollback fixture and the
 * MFA ledger audit — each walked a freshly parsed document and needed the same
 * test before touching a key: an object that is neither `null` nor an array.
 *
 * The copies were identical, and that is exactly the problem: the question is
 * "may I read a property off this value", so a copy that answered it
 * differently (say, accepting an array, or rejecting a class instance) would
 * make one reader accept a document another reader rejects, from the same
 * file.
 *
 * Deliberately shape-only: it does not check a prototype, because every value
 * here comes from `JSON.parse`, which cannot produce anything else.
 */

/**
 * Whether `value` is a parsed JSON object (not `null`, not an array).
 *
 * @param {unknown} value value to test
 * @returns {boolean} true when object properties may be read off it
 */
export function isPlainObject(value) {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}
