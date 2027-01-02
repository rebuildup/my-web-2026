import { type EmojiClickData, EmojiStyle, Theme } from 'emoji-picker-react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { CatalogEntry } from './emoji-catalog.ts';
import type { HomeReactionsData } from './load.ts';
import {
	EMOJI_STYLE_NATIVE,
	REACTION_ERROR_MESSAGES,
	ReactionsWidget,
	THEME_AUTO,
	computeToggleState,
	deriveSlugFromPicker,
	describeMutationError,
} from './widget.tsx';

/**
 * ReactionsWidget smoke tests — server-render the disabled state, the
 * populated state, and the modal-picker shape. The actual
 * `emoji-picker-react` library is client-only (lazy-loaded + mount
 * gated inside a `<dialog>`), so SSR HTML for the picker slot is the
 * skeleton placeholder inside a closed dialog.
 *
 * Click-handler assertions need a DOM environment and live in the
 * `.test.tsx` DOM suite; the impl tests in `load.test.ts` cover the
 * mutation paths (auto-register, dedupe, etc.). The
 * `deriveSlugFromPicker` helper is exported and tested here as a pure
 * function.
 *
 * Branch 43 picker rewrite — picker is a modal opened by a trigger
 * button (not inline). Tests assert the new shape: trigger button
 * presence, dialog/skeleton rendering, the uncapped aggregate list,
 * and the disabled-state placeholder.
 */

const SEEDED_CATALOG: readonly CatalogEntry[] = [
	{ slug: 'thumbs_up', codepoint: '👍', enabled: true },
	{ slug: 'tada', codepoint: '🎉', enabled: true },
	{ slug: 'fire', codepoint: '🔥', enabled: true },
	{ slug: 'rocket', codepoint: '🚀', enabled: true },
	{ slug: 'bulb', codepoint: '💡', enabled: true },
];

const clickEvent = (overrides: Partial<EmojiClickData> = {}): EmojiClickData => ({
	unified: '1f44d',
	unifiedWithoutSkinTone: '1f44d',
	emoji: '👍',
	names: ['thumbs_up', 'thumbs-up', 'thumbs up'],
	imageUrl: '',
	getImageUrl: () => '',
	activeSkinTone: 'neutral' as EmojiClickData['activeSkinTone'],
	isCustom: false,
	...overrides,
});

describe('ReactionsWidget', () => {
	it('renders the disabled placeholder when data.enabled is false', () => {
		const data: HomeReactionsData = {
			target_key: 'home-page',
			aggregates: [],
			viewer_reactions: [],
			catalog: [],
			enabled: false,
		};
		const html = renderToStaticMarkup(<ReactionsWidget data={data} />);
		expect(html).toContain('現在、リアクションを利用できません。');
		expect(html).not.toContain('まだ反応はありません');
		expect(html).not.toContain('リアクションを追加');
		expect(html).not.toContain('このページへのリアクション');
	});

	it('renders aggregate chips with the resolved emoji when data.enabled is true and aggregates are non-empty', () => {
		const data: HomeReactionsData = {
			target_key: 'home-page',
			aggregates: [
				{ kind: 'emoji', value: 'thumbs_up', count: 17 },
				{ kind: 'emoji', value: 'tada', count: 9 },
			],
			// Visitor has reacted with both — chip click would map to
			// DELETE (P1 review finding: widget toggle uses this set,
			// not the aggregate count).
			viewer_reactions: [
				{ kind: 'emoji', value: 'thumbs_up' },
				{ kind: 'emoji', value: 'tada' },
			],
			catalog: SEEDED_CATALOG,
			enabled: true,
		};
		const html = renderToStaticMarkup(<ReactionsWidget data={data} />);
		expect(html).toContain('👍');
		expect(html).toContain('17');
		expect(html).toContain('🎉');
		expect(html).toContain('9');
		// Slug is the opaque stored value — surfaced via title attribute.
		expect(html).toContain(':thumbs_up:');
		expect(html).toContain(':tada:');
		// Issue #1516 task 4 — the visitor's own picks carry the
		// pressed state into the DOM so the selected chip is
		// distinguishable without comparing counts.
		expect(html.match(/aria-pressed="true"/g)).toHaveLength(2);
		expect(html).not.toContain('aria-pressed="false"');
		// Pressed hover must keep the ink plate: the accent ground is
		// restated on `:hover` and the fill sweep is recoloured so the
		// `bg.subtle` disc cannot drop `text.inverse` below WCAG AA.
		const pressedChip = html.match(/<button[^>]*aria-pressed="true"[^>]*>/)?.[0] ?? '';
		expect(pressedChip).toContain(':hover]:bg-c_bg.accent');
		expect(pressedChip).toContain('[data-btn-fill]]:bg-c_rgba(255,_255,_255,_0.16)');
	});

	it('falls back to the raw :slug: text for unknown slug aggregates (DB-backed future)', () => {
		const data: HomeReactionsData = {
			target_key: 'home-page',
			aggregates: [{ kind: 'emoji', value: 'custom_slug', count: 3 }],
			// Visitor has NOT reacted with this slug — chip click would
			// map to PUT, not DELETE.
			viewer_reactions: [],
			catalog: SEEDED_CATALOG,
			enabled: true,
		};
		const html = renderToStaticMarkup(<ReactionsWidget data={data} />);
		// Unresolvable slugs render the literal `:slug:` text so the chip
		// is still visible (and the slug is grep-able in logs).
		expect(html).toContain(':custom_slug:');
		expect(html).toContain('3');
	});

	it('renders the picker modal skeleton during SSR (picker is client-only inside a <dialog>)', () => {
		const data: HomeReactionsData = {
			target_key: 'home-page',
			aggregates: [],
			viewer_reactions: [],
			catalog: SEEDED_CATALOG,
			enabled: true,
		};
		const html = renderToStaticMarkup(<ReactionsWidget data={data} />);
		// Closed <dialog> with skeleton fallback — picker library is
		// lazy-loaded; the catalog metadata is read by the picker on
		// the client, not serialized into SSR HTML.
		expect(html).toContain('<dialog');
		expect(html).toContain('aria-label="Add a reaction"');
		expect(html).toContain('data-testid="home-reactions-picker-skeleton"');
		// The picker MUST NOT be embedded inline in the page.
		expect(html).not.toContain('aria-label="Emoji picker"');
	});

	it('renders a trigger button that opens the picker modal', () => {
		const data: HomeReactionsData = {
			target_key: 'home-page',
			aggregates: [],
			viewer_reactions: [],
			catalog: SEEDED_CATALOG,
			enabled: true,
		};
		const html = renderToStaticMarkup(<ReactionsWidget data={data} />);
		expect(html).toContain('data-testid="home-reactions-open-picker"');
		expect(html).toContain('リアクションを追加');
	});

	it('does not narrate a zero count when enabled but no aggregates', () => {
		const data: HomeReactionsData = {
			target_key: 'home-page',
			aggregates: [],
			viewer_reactions: [],
			catalog: SEEDED_CATALOG,
			enabled: true,
		};
		const html = renderToStaticMarkup(<ReactionsWidget data={data} />);
		expect(html).not.toContain('まだ反応はありません');
		expect(html).toContain('aria-label="リアクションを追加"');
		expect(html).not.toContain('このページへのリアクション');
		expect(html).not.toContain('右のボタン');
		expect(html).not.toContain('気軽にリアクション');
	});

	it.each([
		['home-page', 'リアクションを選ぶ'],
		['about-page', 'リアクションを選ぶ'],
		['contact-page', 'リアクションを選ぶ'],
		['portfolio-list', '作品一覧全体にリアクションを選ぶ'],
		['tools-index', 'リアクションを選ぶ'],
	])('renders the info link without a permanent notice on %s', (target, label) => {
		const html = renderToStaticMarkup(
			<ReactionsWidget
				data={{
					target_key: target,
					aggregates: [],
					viewer_reactions: [],
					catalog: [],
					enabled: true,
				}}
			/>,
		);
		expect(html).toContain(`aria-label="${label}"`);
		expect(html).toContain('href="/privacy#lifecycle-actor-cookie"');
		expect(html).toContain('aria-label="リアクションの記録について"');
		expect(html).not.toContain('data-privacy-notice');
		expect(html).not.toContain('リアクションを追加しますか？');
	});

	it.each([0, 1, 8, 9, 12, 100])('renders all %i aggregates', (size) => {
		const manyAggregates = Array.from({ length: size }, (_, i) => ({
			kind: 'emoji' as const,
			value: `slug_${i}`,
			count: i + 1,
		}));
		const data: HomeReactionsData = {
			target_key: 'home-page',
			aggregates: manyAggregates,
			viewer_reactions: [],
			catalog: SEEDED_CATALOG,
			enabled: true,
		};
		const html = renderToStaticMarkup(<ReactionsWidget data={data} />);
		expect(html.match(/\saria-pressed="(?:true|false)"/g) ?? []).toHaveLength(size);
		for (const chip of manyAggregates) {
			expect(html).toContain(`（${chip.value}） ${chip.count}件`);
		}
		expect(html).not.toContain('すべての反応を見る');
	});

	it('keeps a selected reaction visible to undo when nine chips are recorded', () => {
		const aggregates = Array.from({ length: 9 }, (_, i) => ({
			kind: 'emoji' as const,
			value: `slug_${i}`,
			count: 9 - i,
		}));
		const html = renderToStaticMarkup(
			<ReactionsWidget
				data={{
					target_key: 'home-page',
					aggregates,
					viewer_reactions: [{ kind: 'emoji', value: 'slug_8' }],
					catalog: SEEDED_CATALOG,
					enabled: true,
				}}
			/>,
		);
		expect(html.match(/\saria-pressed="(?:true|false)"/g)).toHaveLength(9);
		expect(html).toMatch(/title=":slug_8:"[^>]*aria-pressed="true"/);
		expect(html).toContain(':slug_7:');
	});
});

describe('deriveSlugFromPicker', () => {
	it('reuses the catalog slug bound to the clicked codepoint', () => {
		// The seeded identity mapping wins over the `u_<unified>`
		// canonical form — `thumbs_up` stays `thumbs_up`, so an old
		// chip and a new pick of the same glyph share one reaction.
		expect(deriveSlugFromPicker(clickEvent(), SEEDED_CATALOG)).toBe('thumbs_up');
	});

	it('prefers u_<unified> over picker names for an emoji the catalog does not know', () => {
		// Picker names are SEARCH TAGS, not identities — see the
		// distinct-glyphs case below for why the tag cannot be the
		// first derivation.
		const result = deriveSlugFromPicker(
			clickEvent({ emoji: '🫶', unified: '1FAF6', names: ['heart_hands', 'heart-hands'] }),
			SEEDED_CATALOG,
		);
		expect(result).toBe('u_1faf6');
	});

	it('keeps distinct glyphs distinct when their first search tag collides', () => {
		// Issue #1489 reproduction: the picker lists `eye` as the first
		// search tag for BOTH 😄 (1f604) and 😁 (1f601). Name-first
		// derivation collapsed both clicks onto the slug `eye`, so the
		// fourth distinct pick toggled an earlier reaction OFF instead
		// of recording a new one.
		const smile = deriveSlugFromPicker(
			clickEvent({ emoji: '😄', unified: '1f604', names: ['eye', 'smile'] }),
			SEEDED_CATALOG,
		);
		const beam = deriveSlugFromPicker(
			clickEvent({ emoji: '😁', unified: '1f601', names: ['eye', 'beaming'] }),
			SEEDED_CATALOG,
		);
		expect(smile).toBe('u_1f604');
		expect(beam).toBe('u_1f601');
		expect(smile).not.toBe(beam);
	});

	it('normalizes sequence dashes so supported sequences still derive a slug', () => {
		const result = deriveSlugFromPicker(
			clickEvent({ emoji: '👨🏻', unified: '1F468-1F3FB', names: ['man_tone1'] }),
			SEEDED_CATALOG,
		);
		expect(result).toBe('u_1f468_1f3fb');
	});

	it('falls back to a valid picker name only when u_<unified> does not fit', () => {
		// A ZWJ chain longer than the 16-char slug bound cannot use the
		// canonical form; the first grammar-valid name keeps the
		// sequence recordable.
		const result = deriveSlugFromPicker(
			clickEvent({
				emoji: '👨‍👨‍👦',
				unified: '1f468-200d-1f468-200d-1f466',
				names: ['family-man-man-boy', 'family man man boy', 'family'],
			}),
			SEEDED_CATALOG,
		);
		expect(result).toBe('family');
	});

	it('skips a slug the catalog already assigns to a different glyph', () => {
		const claimed: readonly CatalogEntry[] = [
			{ slug: 'u_1f604', codepoint: '👿', enabled: true },
			{ slug: 'eye', codepoint: '👁️', enabled: true },
		];
		const result = deriveSlugFromPicker(
			clickEvent({ emoji: '😄', unified: '1f604', names: ['eye', 'smile'] }),
			claimed,
		);
		expect(result).toBe('smile');
	});

	it('returns null for a glyph the catalog disabled, under any alias', () => {
		// `u_1f604` is only the surface case: a curated-off glyph must
		// not come back through a different name either.
		const disabled: readonly CatalogEntry[] = [
			{ slug: 'u_1f604', codepoint: '😄', enabled: false },
		];
		const result = deriveSlugFromPicker(
			clickEvent({ emoji: '😄', unified: '1f604', names: ['smile'] }),
			disabled,
		);
		expect(result).toBeNull();
	});

	it('does not collapse two distinct long-sequence glyphs onto one fallback slug', () => {
		// Both family sequences overflow `u_<unified>`, so both fall
		// back to the shared name `family`. The first pick minted the
		// chip in-session; the second must refuse rather than toggle
		// the first glyph's reaction.
		const local = [{ kind: 'emoji' as const, value: 'family', count: 1, codepoint: '👨‍👨‍👦' }];
		const result = deriveSlugFromPicker(
			clickEvent({
				emoji: '👨‍👩‍👦',
				unified: '1f468-200d-1f469-200d-1f466',
				names: ['family'],
			}),
			SEEDED_CATALOG,
			local,
		);
		expect(result).toBeNull();
	});

	it('reuses a slug this session already minted for the same codepoint', () => {
		const local = [{ kind: 'emoji' as const, value: 'unicorn', count: 1, codepoint: '🦄' }];
		const result = deriveSlugFromPicker(
			clickEvent({ emoji: '🦄', unified: '1f984', names: ['unicorn_face'] }),
			SEEDED_CATALOG,
			local,
		);
		expect(result).toBe('unicorn');
	});

	it('returns null when neither path yields a usable slug', () => {
		// Synthetic: unified is too long to be a safe fallback.
		const tooLongUnified = '1'.repeat(20);
		const result = deriveSlugFromPicker(
			clickEvent({
				emoji: '❓',
				unified: tooLongUnified,
				names: ['has space', 'has-hyphen'],
			}),
			SEEDED_CATALOG,
		);
		expect(result).toBeNull();
	});
});

describe('computeToggleState', () => {
	// P1 review finding — the widget's local state was never updated
	// after a successful PUT/DELETE, so subsequent clicks on the same
	// chip kept sending the same action (always PUT for never-added
	// emojis; always DELETE for already-added emojis) and a chip
	// added by another visitor produced a duplicate `{count: 1}`
	// chip instead of incrementing the existing one. These tests
	// drive the pure state machine through a single-page ADD →
	// REMOVE → ADD interaction without needing a DOM.

	it('first click on a fresh emoji produces action="add" and appends to both states', () => {
		const result = computeToggleState({
			currentViewerReactions: [],
			currentAggregates: [],
			kind: 'emoji',
			value: 'thumbs_up',
			codepoint: '👍',
		});
		expect(result.action).toBe('add');
		expect(result.nextViewerReactions).toEqual([{ kind: 'emoji', value: 'thumbs_up' }]);
		expect(result.nextAggregates).toEqual([
			{ kind: 'emoji', value: 'thumbs_up', count: 1, codepoint: '👍' },
		]);
	});

	it('click on an emoji already in aggregates from another visitor INCREMENTS the chip, not duplicates', () => {
		// P1 review finding: the previous widget code appended
		// unconditionally, producing `[{thumbs_up, 5}, {thumbs_up, 1}]`
		// when this visitor reacted to an emoji already aggregated
		// from someone else.
		const result = computeToggleState({
			currentViewerReactions: [],
			currentAggregates: [{ kind: 'emoji', value: 'thumbs_up', count: 5 }],
			kind: 'emoji',
			value: 'thumbs_up',
			codepoint: '👍',
		});
		expect(result.action).toBe('add');
		expect(result.nextViewerReactions).toEqual([{ kind: 'emoji', value: 'thumbs_up' }]);
		expect(result.nextAggregates).toEqual([{ kind: 'emoji', value: 'thumbs_up', count: 6 }]);
	});

	it('ADD → REMOVE → ADD within a single page render flips action correctly each time (P1 regression)', () => {
		// The previous code read `data.viewer_reactions` (SSR snapshot)
		// for the toggle predicate, so after the first ADD a second
		// click would still see `exists === false` and fire PUT
		// again. The pure helper is fed the *current* viewerReactions
		// and currentAggregates on every call, so the interaction
		// below must produce add → remove → add.
		let viewerReactions: readonly { kind: 'emoji' | 'image'; value: string }[] = [];
		let aggregates: readonly {
			kind: 'emoji' | 'image';
			value: string;
			count: number;
			codepoint?: string;
		}[] = [];

		// 1. ADD — fresh emoji, no prior state.
		let step = computeToggleState({
			currentViewerReactions: viewerReactions,
			currentAggregates: aggregates,
			kind: 'emoji',
			value: 'thumbs_up',
			codepoint: '👍',
		});
		viewerReactions = step.nextViewerReactions;
		aggregates = step.nextAggregates;
		expect(step.action).toBe('add');
		expect(viewerReactions).toEqual([{ kind: 'emoji', value: 'thumbs_up' }]);
		expect(aggregates).toEqual([{ kind: 'emoji', value: 'thumbs_up', count: 1, codepoint: '👍' }]);

		// 2. REMOVE — same emoji, this visitor has it.
		step = computeToggleState({
			currentViewerReactions: viewerReactions,
			currentAggregates: aggregates,
			kind: 'emoji',
			value: 'thumbs_up',
		});
		viewerReactions = step.nextViewerReactions;
		aggregates = step.nextAggregates;
		expect(step.action).toBe('remove');
		expect(viewerReactions).toEqual([]);
		expect(aggregates).toEqual([]);

		// 3. ADD again — re-adds to the chip with codepoint + count=1.
		step = computeToggleState({
			currentViewerReactions: viewerReactions,
			currentAggregates: aggregates,
			kind: 'emoji',
			value: 'thumbs_up',
			codepoint: '👍',
		});
		viewerReactions = step.nextViewerReactions;
		aggregates = step.nextAggregates;
		expect(step.action).toBe('add');
		expect(viewerReactions).toEqual([{ kind: 'emoji', value: 'thumbs_up' }]);
		expect(aggregates).toEqual([{ kind: 'emoji', value: 'thumbs_up', count: 1, codepoint: '👍' }]);
	});

	it("remove on the visitor's last reaction drops the chip entirely", () => {
		const result = computeToggleState({
			currentViewerReactions: [{ kind: 'emoji', value: 'thumbs_up' }],
			currentAggregates: [{ kind: 'emoji', value: 'thumbs_up', count: 1, codepoint: '👍' }],
			kind: 'emoji',
			value: 'thumbs_up',
		});
		expect(result.action).toBe('remove');
		expect(result.nextViewerReactions).toEqual([]);
		// Chip count went 1 → 0; the 0 chip is dropped because the
		// upstream API never surfaces count=0 chips.
		expect(result.nextAggregates).toEqual([]);
	});

	it('remove on a chip shared with other visitors decrements without dropping', () => {
		const result = computeToggleState({
			currentViewerReactions: [{ kind: 'emoji', value: 'thumbs_up' }],
			currentAggregates: [{ kind: 'emoji', value: 'thumbs_up', count: 4, codepoint: '👍' }],
			kind: 'emoji',
			value: 'thumbs_up',
		});
		expect(result.action).toBe('remove');
		expect(result.nextViewerReactions).toEqual([]);
		// Codepoint survives the decrement — only the count changes.
		expect(result.nextAggregates).toEqual([
			{ kind: 'emoji', value: 'thumbs_up', count: 3, codepoint: '👍' },
		]);
	});

	it('does not mutate the input arrays', () => {
		// Defensive: the helper must be pure — callers rely on this to
		// compare previous vs next snapshots without surprises.
		const viewerReactions = [{ kind: 'emoji' as const, value: 'thumbs_up' }];
		const aggregates = [{ kind: 'emoji' as const, value: 'thumbs_up', count: 2 }];
		const snapshotV = [...viewerReactions];
		const snapshotA = [...aggregates];
		computeToggleState({
			currentViewerReactions: viewerReactions,
			currentAggregates: aggregates,
			kind: 'emoji',
			value: 'tada',
			codepoint: '🎉',
		});
		expect(viewerReactions).toEqual(snapshotV);
		expect(aggregates).toEqual(snapshotA);
	});
});

describe('describeMutationError (Issue #456)', () => {
	it('turns the upstream 429 reason into actionable visitor copy', () => {
		const message = describeMutationError('rate_limited');
		expect(message).toBe(REACTION_ERROR_MESSAGES.rate_limited);
		// The advice must be the retry window the API advertises, not a
		// bare machine code.
		expect(message).toContain('1分後');
		expect(message).not.toContain('rate_limited');
	});

	it('falls back to the generic failure copy for an unknown or absent reason', () => {
		expect(describeMutationError('something_new')).toBe(REACTION_ERROR_MESSAGES.upstream_error);
		expect(describeMutationError(undefined)).toBe(REACTION_ERROR_MESSAGES.upstream_error);
		expect(describeMutationError(null)).toBe(REACTION_ERROR_MESSAGES.upstream_error);
	});

	it('every mapped reason resolves to non-empty Japanese copy', () => {
		for (const reason of Object.keys(REACTION_ERROR_MESSAGES)) {
			expect(describeMutationError(reason).length).toBeGreaterThan(0);
		}
	});
});

/**
 * Issue #724 — the picker style constants are string literals rather
 * than library enum members, because importing `EmojiStyle` / `Theme` as
 * VALUES pulls the whole 335 KB `emoji-picker-react` library into the
 * shared client entry chunk and defeats the `lazy()` split that keeps
 * the picker out of first paint.
 *
 * The duplication is only safe while it is pinned to the library's own
 * enum members, so this suite asserts the equality at runtime: a library
 * upgrade that renames or re-values `EmojiStyle.NATIVE` / `Theme.AUTO`
 * fails here instead of shipping a picker with the wrong style.
 *
 * Importing the enum members as values is safe HERE and only here: a
 * test file is never part of the client bundle.
 */
describe('picker style constants (Issue #724)', () => {
	it('matches the library enum members it replaced', () => {
		expect(EMOJI_STYLE_NATIVE).toBe(EmojiStyle.NATIVE);
		expect(THEME_AUTO).toBe(Theme.AUTO);
	});

	it('keeps the "native" style, so no emoji image set is bundled or fetched', () => {
		expect(EMOJI_STYLE_NATIVE).toBe('native');
	});
});
