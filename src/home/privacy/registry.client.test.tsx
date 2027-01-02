import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import {
	PUBLIC_DELETION_REQUEST_CHANNEL,
	getPublishedPublicDataLifecycle,
} from '../../privacy/data-lifecycle.ts';
import { PrivacyRegistry } from './registry.tsx';

const entries = getPublishedPublicDataLifecycle();

afterEach(() => {
	cleanup();
	window.history.replaceState(null, '', '/');
});

describe('privacy lifecycle links', () => {
	it('opens the matching entry and related reaction record on direct entry', () => {
		window.history.replaceState(null, '', '/privacy#lifecycle-actor-cookie');
		const { container } = render(
			<PrivacyRegistry
				entries={entries}
				deletionRequestChannel={PUBLIC_DELETION_REQUEST_CHANNEL}
			/>,
		);
		expect(container.querySelector<HTMLDetailsElement>('#lifecycle-actor-cookie')?.open).toBe(true);
		expect(container.querySelector<HTMLDetailsElement>('#lifecycle-reaction-rows')?.open).toBe(
			true,
		);
		expect(container.querySelector<HTMLDetailsElement>('#lifecycle-analytics-events')?.open).toBe(
			false,
		);
		expect(container.querySelector('a[href="#lifecycle-reaction-rows"]')).toBeTruthy();
	});

	it('opens a matching entry on hash changes without opening unrelated elements', () => {
		const { container } = render(
			<PrivacyRegistry
				entries={entries}
				deletionRequestChannel={PUBLIC_DELETION_REQUEST_CHANNEL}
			/>,
		);
		window.history.replaceState(null, '', '/privacy#lifecycle-analytics-events');
		window.dispatchEvent(new HashChangeEvent('hashchange'));
		expect(container.querySelector<HTMLDetailsElement>('#lifecycle-analytics-events')?.open).toBe(
			true,
		);
		expect(container.querySelector<HTMLDetailsElement>('#lifecycle-actor-cookie')?.open).toBe(
			false,
		);
		window.history.replaceState(null, '', '/privacy#not-an-entry');
		window.dispatchEvent(new HashChangeEvent('hashchange'));
		expect(container.querySelector<HTMLDetailsElement>('#lifecycle-actor-cookie')?.open).toBe(
			false,
		);
	});
});
