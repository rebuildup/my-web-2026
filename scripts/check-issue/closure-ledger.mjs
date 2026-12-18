#!/usr/bin/env node
/**
 * Closure-ledger record loader (Issue #1504).
 *
 * The ledger used to be ONE committed file,
 * `quality/ledgers/closure-ledger.json`, whose `entries` array every
 * ticket PR appended to. Parallel merges collided on the same region
 * of the same file, and hand-resolved JSON then tripped `format:check`
 * — the conflict/format chain this issue removes.
 *
 * The record is now a DIRECTORY: `quality/ledgers/closure/` holds
 * `meta.json` (schemaVersion / purpose / audit.windows — the parts
 * that change rarely) and `entries.jsonl`, an append-only JSON Lines
 * log with one entry object per line. `.gitattributes` marks the log
 * `merge=union`, so two PRs appending different entries at EOF merge
 * cleanly instead of conflicting; the loader still fails closed on a
 * duplicate `issue` (the one corruption union merge could produce).
 *
 * `loadClosureLedger` accepts either form so `--record=` keeps working
 * for fixtures and for the pre-split file:
 *
 *   - a directory  → meta.json + entries.jsonl;
 *   - a file       → the legacy single-document ledger, parsed as-is.
 *
 * Both callers (`closure.mjs`, `closure-remote.mjs`) only ever consume
 * the assembled `{ audit, entries }` object, so nothing downstream
 * changes.
 */

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

/** The canonical on-disk location of the closure record. */
export const CLOSURE_LEDGER_DIR = 'quality/ledgers/closure';

/** The metadata file inside the directory record (no entries). */
export const CLOSURE_LEDGER_META = 'meta.json';

/** The append-only entry log inside the directory record. */
export const CLOSURE_LEDGER_ENTRIES = 'entries.jsonl';

function parseJsonFile(path) {
	try {
		return { value: JSON.parse(readFileSync(path, 'utf8')) };
	} catch (error) {
		return { error: `unparsable record: ${path} (${error.message})` };
	}
}

/**
 * Parse `entries.jsonl`: one JSON object per non-empty line.
 *
 * Every line must carry a numeric `issue`; a duplicated `issue` means
 * the union merge kept the same entry twice and the record is
 * ambiguous, so it fails closed rather than picking a side.
 *
 * @param {string} path absolute path of the entry log
 * @returns {{entries?: object[], error?: string}}
 */
function loadEntriesJsonl(path) {
	let text;
	try {
		text = readFileSync(path, 'utf8');
	} catch (error) {
		return { error: `unreadable record: ${path} (${error.message})` };
	}
	const entries = [];
	const seen = new Set();
	const lines = text.split('\n');
	for (let index = 0; index < lines.length; index += 1) {
		const line = lines[index].trim();
		if (line === '') continue;
		let entry;
		try {
			entry = JSON.parse(line);
		} catch (error) {
			return {
				error: `unparsable record: ${path}:${index + 1} (${error.message})`,
			};
		}
		if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
			return {
				error: `unparsable record: ${path}:${index + 1} (each line must be one JSON object)`,
			};
		}
		if (typeof entry.issue !== 'number' || !Number.isInteger(entry.issue)) {
			return {
				error: `unparsable record: ${path}:${index + 1} (entry.issue must be an integer)`,
			};
		}
		if (seen.has(entry.issue)) {
			return {
				error: `unparsable record: ${path}:${index + 1} (duplicate entry for issue ${entry.issue})`,
			};
		}
		seen.add(entry.issue);
		entries.push(entry);
	}
	return { entries };
}

/**
 * Load the ledger from a directory record.
 *
 * The directory holds exactly `meta.json` and `entries.jsonl`; any
 * other direct child is rejected so a stray file cannot silently
 * escape the record. Entries are returned sorted by issue number so
 * the assembled ledger is deterministic regardless of append order.
 *
 * @param {string} dir absolute path of the record directory
 * @returns {{value?: object, error?: string}}
 */
function loadLedgerDir(dir) {
	const metaPath = join(dir, CLOSURE_LEDGER_META);
	let meta;
	try {
		meta = statSync(metaPath);
	} catch {
		return {
			error: `unreadable record: ${metaPath} (the directory record needs ${CLOSURE_LEDGER_META})`,
		};
	}
	if (!meta.isFile()) {
		return { error: `unreadable record: ${metaPath}` };
	}
	const parsedMeta = parseJsonFile(metaPath);
	if (parsedMeta.error) return parsedMeta;
	const metaValue = parsedMeta.value;
	if (!metaValue || typeof metaValue !== 'object' || Array.isArray(metaValue)) {
		return { error: `unparsable record: ${metaPath} (meta.json must be a JSON object)` };
	}

	let items;
	try {
		items = readdirSync(dir, { withFileTypes: true });
	} catch (error) {
		return { error: `unreadable record: ${dir} (${error.message})` };
	}
	for (const item of items) {
		if (item.name === CLOSURE_LEDGER_META || item.name === CLOSURE_LEDGER_ENTRIES) continue;
		return {
			error: `unparsable record: ${join(dir, item.name)} (the directory record holds only ${CLOSURE_LEDGER_META} and ${CLOSURE_LEDGER_ENTRIES})`,
		};
	}

	const loaded = loadEntriesJsonl(join(dir, CLOSURE_LEDGER_ENTRIES));
	if (loaded.error) return loaded;
	const entries = loaded.entries;
	entries.sort((a, b) => a.issue - b.issue);

	return {
		value: {
			schemaVersion: metaValue.schemaVersion,
			purpose: metaValue.purpose,
			audit: metaValue.audit,
			entries,
		},
	};
}

/**
 * Load the closure record from `recordPath` (relative to cwd or
 * absolute). A directory loads the split record; anything else is
 * treated as the legacy single-file ledger.
 *
 * @param {string} recordPath
 * @returns {{value?: object, error?: string}}
 */
export function loadClosureLedger(recordPath) {
	const path = resolve(process.cwd(), recordPath);
	let stats;
	try {
		stats = statSync(path);
	} catch {
		return { error: `unreadable record: ${path}` };
	}
	if (stats.isDirectory()) return loadLedgerDir(path);
	const parsed = parseJsonFile(path);
	if (parsed.error) return { error: `unparsable record: ${path} (${parsed.error})` };
	return { value: parsed.value };
}
