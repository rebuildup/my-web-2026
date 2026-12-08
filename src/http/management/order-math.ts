/**
 * Pure order-list operations (Issue #1462, spec §4).
 *
 * An order is an array of record ids; the first element is the most
 * preferred. There are no priority attributes — position is the only
 * ordering signal. Every function takes the current member list and
 * returns either the next list or a rejection. No I/O, no clock, no
 * D1 — the store layer owns membership/eligibility rules and the
 * HTTP layer owns collection-kind rules (full vs. subset).
 */

import { LIMITS, MGMT_ERROR, ManagementError } from './contract.ts';

function invalidOrder(reason: string): never {
	throw new ManagementError(MGMT_ERROR.invalidOrder, reason);
}

export interface MovePayload {
	id: string;
	before?: string;
	after?: string;
	position?: 'first' | 'last';
}

export interface SwapPayload {
	ids: [string, string];
}

export interface InsertPayload {
	id: string;
	before?: string;
	after?: string;
	position?: 'first' | 'last';
}

export interface RemovePayload {
	id: string;
}

export type OrderOp =
	| { op: 'move'; payload: MovePayload }
	| { op: 'swap'; payload: SwapPayload }
	| { op: 'insert'; payload: InsertPayload }
	| { op: 'remove'; payload: RemovePayload };

function anchorCount(payload: { before?: string; after?: string; position?: string }): number {
	return (
		(payload.before !== undefined ? 1 : 0) +
		(payload.after !== undefined ? 1 : 0) +
		(payload.position !== undefined ? 1 : 0)
	);
}

/**
 * Resolve an insertion index into `list` (which already excludes the
 * moving element for `move`, or is the current list for `insert`).
 * Exactly one anchor is required; `before`/`after` name a member,
 * `position` names an end. An empty target list only accepts
 * `position` (spec §4: "挿入先が空ならfirst/lastのみ").
 */
function insertionIndex(
	list: readonly string[],
	payload: { before?: string; after?: string; position?: 'first' | 'last' },
	movingId: string | null,
): number {
	if (anchorCount(payload) !== 1) {
		invalidOrder('exactly one of before, after or position is required');
	}
	if (payload.position !== undefined) {
		if (payload.position !== 'first' && payload.position !== 'last') {
			invalidOrder('position must be first or last');
		}
		return payload.position === 'first' ? 0 : list.length;
	}
	if (list.length === 0) {
		invalidOrder('an empty order only accepts position first/last');
	}
	const anchor = payload.before ?? payload.after;
	if (anchor === undefined) invalidOrder('missing anchor');
	if (anchor === movingId) invalidOrder('an element cannot anchor itself');
	const index = list.indexOf(anchor);
	if (index === -1) invalidOrder('anchor is not a member of this order');
	return payload.before !== undefined ? index : index + 1;
}

/**
 * Apply one PATCH op to the member list. Membership rules that depend
 * on the resource (does `id` belong, is `insert` allowed here) are the
 * caller's job — this function only enforces list mechanics.
 */
export function applyOrderOp(current: readonly string[], op: OrderOp): string[] {
	switch (op.op) {
		case 'move': {
			const { id, ...anchors } = op.payload;
			const from = current.indexOf(id);
			if (from === -1) invalidOrder('move target is not a member of this order');
			const rest = current.filter((member) => member !== id);
			const index = insertionIndex(rest, anchors, id);
			const next = [...rest];
			next.splice(index, 0, id);
			return next;
		}
		case 'swap': {
			const [a, b] = op.payload.ids;
			if (a === b) invalidOrder('swap requires two different ids');
			const ia = current.indexOf(a);
			const ib = current.indexOf(b);
			if (ia === -1 || ib === -1) invalidOrder('swap ids must both be members');
			const next = [...current];
			next[ia] = b;
			next[ib] = a;
			return next;
		}
		case 'insert': {
			const { id, ...anchors } = op.payload;
			if (current.includes(id)) invalidOrder('insert target is already a member');
			const index = insertionIndex([...current], anchors, null);
			const next = [...current];
			next.splice(index, 0, id);
			return next;
		}
		case 'remove': {
			const { id } = op.payload;
			if (!current.includes(id)) invalidOrder('remove target is not a member');
			return current.filter((member) => member !== id);
		}
	}
}

/**
 * Validate a PUT `items` array against the current members.
 *
 *   - `full` collections (`projects`, `agents`,
 *     `projects:<id>:goals`) accept exactly a permutation of the
 *     current members — membership is decided by resource CRUD.
 *   - `subset` collections (`goals:<id>:agents`) accept any duplicate-
 *     free list whose members the caller has verified exist.
 *
 * Returns the canonical id list (deduplicated check included).
 */
export function validatePutItems(
	current: readonly string[],
	items: readonly string[],
	mode: 'full' | 'subset',
): string[] {
	if (items.length > LIMITS.orderIds) {
		invalidOrder(`order lists are limited to ${LIMITS.orderIds} ids`);
	}
	const normalized = items.map((id) => {
		if (typeof id !== 'string' || !UUID_RE.test(id)) invalidOrder('items must be UUIDs');
		return id.toLowerCase();
	});
	if (new Set(normalized).size !== normalized.length) {
		invalidOrder('items must not contain duplicates');
	}
	if (mode === 'full') {
		const currentSet = new Set(current);
		const itemSet = new Set(normalized);
		if (itemSet.size !== currentSet.size || ![...itemSet].every((id) => currentSet.has(id))) {
			invalidOrder('PUT on a full collection must permute the current members exactly');
		}
	}
	return normalized;
}

const UUID_RE = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

/** Whether two id lists are identical (order-sensitive). */
export function sameOrder(a: readonly string[], b: readonly string[]): boolean {
	return a.length === b.length && a.every((id, index) => id === b[index]);
}
