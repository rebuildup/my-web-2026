/** Distinguish transport failure from validation, cancellation or server errors. */
export class CatalogueUnavailable extends Error {}

/**
 * Browser transport for the first catalogue page only. A transient gateway
 * failure on Back used to discard the whole list after history restoration.
 * Repeat one idempotent request, never a continuation, a rejected search,
 * or an abandoned navigation. The server function still owns the payload
 * and public visibility. There is no fallback to a previous visitor's data.
 */
export async function fetchCatalogueStart(input: RequestInfo | URL, init?: RequestInit) {
	if (init?.method !== 'GET') return fetch(input, init);
	for (let attempt = 0; attempt < 2; attempt++) {
		init.signal?.throwIfAborted();
		let response: Response;
		try {
			response = await fetch(input, init);
		} catch (error) {
			if (init.signal?.aborted || !(error instanceof TypeError)) throw error;
			continue;
		}
		if (response.status !== 502 && response.status !== 503 && response.status !== 504) {
			return response;
		}
		// Never turn a gateway's raw response into an exception or a list.
		void response.body?.cancel().catch(() => {});
		if (response.headers.has('Retry-After')) break;
	}
	throw new CatalogueUnavailable('Portfolio catalogue unavailable');
}
