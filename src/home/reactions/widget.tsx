import { Await } from '@tanstack/react-router';
import type { EmojiClickData, EmojiStyle, Theme } from 'emoji-picker-react';
import { type ReactNode, Suspense, lazy, memo, useEffect, useId, useRef, useState } from 'react';
import { css, cx } from '../../../styled-system/css';
import { Button } from '../../editorial/primitives/controls/Button';
import {
	infoTooltipTrigger,
	privacyTooltip,
} from '../../editorial/primitives/controls/compact-surfaces';
import { useControlHoverMotion } from '../../editorial/primitives/controls/control-hover';
import { MaterialSymbol } from '../../editorial/primitives/media/Symbol';
import { noteMonoSm, noteSansSm } from '../../editorial/primitives/type/shared-styles';
import type { ReactionAggregate } from '../../http/reactions/schema';
import { classifySlugCandidate } from '../../i18n/text/slug-identity';
import { createAuditLogger } from '../../logging/logger';
import { REACTION_STORAGE } from '../../privacy/compact-notice';
import { EMOJI_SLUG_GRAMMAR } from '../../reactions/slug-regex';
import { HOME_REACTIONS_TARGET } from '../../reactions/targets';
import { ReactionStorageConfirmation } from '../privacy/compact';
import { ControlFillLayer, ControlFrameLayer } from './controls/control-layers';
import { INFO_GLYPH_PATH } from './controls/glyph-paths';
import { PageShareRow } from './controls/share';
import { resolveEmojiSlug } from './emoji-catalog';
import type { HomeReactionsData } from './load';
import { addHomeReaction, removeHomeReaction, withReactionDeadline } from './load';

/**
 * `emoji-picker-react` v4 exports `EmojiStyle` and `Theme` as **string
 * enums**, so importing them as values is a runtime edge: it pulls the
 * whole 335 KB library into the shared client entry chunk and defeats the
 * `lazy()` split below, which is the one thing that keeps the picker out
 * of first paint. The enum members' runtime values are plain strings, so
 * these two literals carry exactly the same information without the eager
 * edge.
 *
 * The duplication is not allowed to drift: `widget.test.tsx` asserts both
 * literals against the library's own enum members, so a library upgrade
 * that renames or re-values a member fails the test instead of shipping a
 * picker with the wrong style.
 *
 * Exported so that test can assert against the library without the
 * widget module importing the library's values.
 */
export const EMOJI_STYLE_NATIVE = 'native' as EmojiStyle;
export const THEME_AUTO = 'auto' as Theme;

/**
 * Widget-side diagnostics go through the shared redacting logger
 * (Issue #467): the rejection value of a server function can carry
 * upstream response detail, and this runs in the visitor's browser
 * console, which is trivially captured.
 */
const widgetLogger = createAuditLogger('home.reactions');

/**
 * Visitor-facing emoji reactions widget for the home page
 * (Ticket E / Branch 37; picker rewrite on branch 43).
 *
 * Reactions are stored as opaque `:slug:` identifiers (e.g.
 * `:thumbs_up:`). The DB-backed catalog (`reaction_emoji_catalog`,
 * Ticket G / branch 39) maps slugs to emoji codepoints at render time
 * so the home stays the single place that knows how to draw a
 * reaction.
 *
 * Branch 43 picker rewrite — `emoji-picker-react` integration +
 * visitor-driven catalog growth:
 *
 *   - The library picker (ealush/emoji-picker-react v4) owns the
 *     full picker UX: category navigation, search, sticky section
 *     headers, scroll viewport. We render it with
 *     `emojiStyle="native"` so every glyph is a plain Unicode
 *     character — there is **no** CDN fetch and **no** bundled emoji
 *     image set in the SSR / client bundles.
 *
 *   - `reaction_emoji_catalog` is the canonical storage mapping.
 *     When the visitor clicks an emoji the picker resolves to a
 *     slug + codepoint; if the slug is **already** in the catalog
 *     the loader accepts it as before; if the slug is **unknown**
 *     the loader auto-inserts it (with `created_by='visitor'` and
 *     the picker-supplied codepoint) before forwarding the reaction
 *     to /api/v1/reactions. This lets visitors react with any
 *     standard Unicode emoji without operator intervention — the
 *     catalog grows organically. Admin-disabled slugs are still
 *     rejected (auto-register never silently re-enables a curated
 *     entry).
 *
 *   - The picker is rendered inside a native `<dialog>` opened by a
 *     trigger button. It is **not** embedded in the page; ESC and
 *     backdrop click close it. The library is loaded lazily and only
 *     when the dialog opens, keeping the SSR HTML small and the
 *     initial paint focused on the recorded-reactions panel.
 *
 *   - When a recorded reaction chip is decremented to count 0 (the
 *     visitor removed their only reaction), the chip is dropped from
 *     the local state instead of rendering as "0". This matches the
 *     aggregate API contract — a `(kind, value)` with `count === 0`
 *     is not surfaced.
 *
 * Close the picker immediately and announce pending work. Commit the chip
 * and its count only when the server acknowledges the chosen operation.
 */
const EmojiPicker = lazy(() => import('emoji-picker-react'));

/**
 * The add-reaction glyph — a face (outline, eyes, smile) carrying a
 * small `+` badge, drawn for the 20px chip slot. The Material Symbols
 * emoticon outline inks barely a third of its viewBox width, so at
 * chip size it collapsed to an unreadable dot (supervisor review, PR
 * #1821); this stroked face keeps its contour, eyes and mouth legible
 * at render size, and the `+` carries the "add" meaning the bare
 * `追加` label used to — without reading as "add a tool" or "add a
 * contact" on targets that are not the home guestbook.
 */
function AddReactionGlyph() {
	return (
		<svg
			aria-hidden="true"
			focusable="false"
			height={20}
			viewBox="0 0 24 24"
			width={20}
			xmlns="http://www.w3.org/2000/svg"
		>
			<circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" strokeWidth="1.6" />
			<circle cx="7.5" cy="8.8" r="1.05" fill="currentColor" />
			<circle cx="12.5" cy="8.8" r="1.05" fill="currentColor" />
			<path
				d="M7.2 12.4Q10 15.2 12.8 12.4"
				fill="none"
				stroke="currentColor"
				strokeWidth="1.6"
				strokeLinecap="round"
			/>
			<path
				d="M18.2 16V20.4M15.8 18.2H20.6"
				fill="none"
				stroke="currentColor"
				strokeWidth="1.7"
				strokeLinecap="round"
			/>
		</svg>
	);
}

const UNAVAILABLE_MESSAGE = '現在、リアクションを利用できません。';
const ADD_REACTION_LABEL = 'リアクションを追加';

/**
 * Chrome shared by every control in the reactions row — recorded
 * chips AND the add button render this exact object so the row reads
 * as one control family: `bg.surface` tiles, hairline frame,
 * `controlFloat` shadow, the shared transition, and the `buttonPop`
 * hover pop.
 */
const REACTION_CONTROL_CHROME = css.raw({
	display: 'inline-flex',
	alignItems: 'center',
	gap: '1',
	paddingInline: '2',
	minHeight: '8',
	// Discord-style rounded rectangle (~25% of the 32px height).
	borderRadius: 'md',
	// No layout border — the frame is an overlay so the fill sweep
	// reaches the control's edge.
	borderWidth: '0',
	position: 'relative',
	overflow: 'hidden',
	// Same surface vocabulary as `secondary` Button — `bg.surface`
	// resting, `bg.subtle` hover fill — but the frame stays a
	// hairline: these are lighter-weight toggles than action buttons.
	backgroundColor: 'bg.surface',
	color: 'text.default',
	fontFamily: 'sans',
	fontSize: 'sm',
	cursor: 'pointer',
	// Literal for the same extractor reason as every other shared
	// style: Panda cannot follow imported style objects here, so the
	// list is spelled out — the 150ms step is the `durations.control`
	// raw token (Issue #1484), resolved at generation time.
	transition:
		'background-color {durations.control} ease, color {durations.control} ease, border-color {durations.control} ease, transform {durations.control} ease, box-shadow {durations.control} ease',
	boxShadow: '0 1px 2px rgba(11, 16, 32, 0.05), 0 12px 32px rgba(11, 16, 32, 0.14)',
	_active: { transform: 'translateY(1px)' },
	_hover: { boxShadow: '0 2px 4px rgba(11, 16, 32, 0.06), 0 20px 48px rgba(11, 16, 32, 0.18)' },
	// NOTE: the `buttonPop` declaration is NOT in the shared chrome —
	// it is inlined in each component's css() call so the animation
	// and its hover trigger are declared in the same region.
	_focusVisible: {
		outline: '2px solid {colors.border.focus}',
		outlineOffset: '2px',
	},
});

/**
 * The visitor's own pick reads as a filled accent chip — the same
 * `bg.accent` / `text.inverse` pair the consent toast uses — so the
 * selected state survives the aggregate count never saying WHO
 * reacted. A `css.raw` const (not an inline className literal) keeps
 * the background off the C-6 control-lookalike scan, which reads
 * object literals inside a `<button>`'s className attribute.
 */
const CHIP_PRESSED = css.raw({
	'&[aria-pressed="true"]': {
		backgroundColor: 'bg.accent',
		color: 'text.inverse',
	},
	// Hover must not undo the ink fill: a hover repaint of `bg.subtle`
	// and the fill sweep's `bg.subtle` disc would both drop
	// `text.inverse` below WCAG AA on the accent plate. Restate the
	// accent ground on hover and give the sweep a translucent light
	// disc that keeps the plate dark.
	'&[aria-pressed="true"]:hover': { backgroundColor: 'bg.accent' },
	'&[aria-pressed="true"] [data-btn-fill]': {
		backgroundColor: 'rgba(255, 255, 255, 0.16)',
	},
	// The count label carries `noteMonoSm`'s own `text.muted`
	// declaration, which beats inheritance — restate the inverse
	// ink on the glyph itself or the digit fails contrast on the
	// accent fill (Storybook axe, widget#Populated).
	'&[aria-pressed="true"] [data-btn-char]': { color: 'text.inverse' },
});

/** Clip band shared by reaction-control labels (~0.65em headroom each side). */
const CONTROL_LABEL_CLIP = css.raw({
	position: 'relative',
	display: 'inline-flex',
	alignItems: 'center',
	height: '1.35em',
	marginBlock: '-0.175em',
	overflow: 'hidden',
});

export interface ReactionsWidgetProps {
	data: HomeReactionsData;
}

/**
 * Derive a catalog-shaped slug from an `EmojiClickData` event.
 *
 *   - If an enabled catalog entry already maps this exact codepoint
 *     to a slug, reuse it — the picker and the chips must agree on
 *     the glyph's identity (e.g. `thumbs_up` stays `thumbs_up`).
 *     The same-session aggregate chips extend that rule to slugs the
 *     visitor minted during this session that the SSR-time catalog
 *     snapshot does not know yet.
 *   - For an emoji the catalog does not know, the canonical
 *     `u_<unified>` form (dashes folded to underscores) is tried
 *     FIRST, before `clicked.names`: the library's search tags are
 *     shared across emoji (😄 `1f604` and 😁 `1f601` both list `eye`
 *     first), so deriving the slug from a name can collapse two
 *     DISTINCT glyphs onto one slug — the second click then toggles
 *     the first reaction off (Issue #1489 reproduction).
 *   - `clicked.names` remains the fallback only when `u_<unified>`
 *     does not fit the `^[a-z][a-z0-9_]*$` grammar — longer
 *     supported sequences (ZWJ chains) overflow the 16-char bound
 *     and must still record.
 *   - A candidate slug that the catalog already assigns to a
 *     DIFFERENT glyph is skipped rather than reused.
 *
 * Returns `null` when no candidate yields a usable slug — the caller
 * surfaces an inline error instead of forwarding the reaction.
 *
 * Issue #433: every candidate goes through the canonical
 * `EMOJI_SLUG_GRAMMAR` (`src/reactions/slug-regex.ts`) and the shared
 * `classifySlugCandidate`, so this widget no longer carries its own
 * copy of the pattern and a non-ASCII CLDR name is refused by the
 * platform's Unicode policy instead of by a duplicated regex. The
 * `u_<unified>` candidate is unaffected: `unified` is ASCII hex by
 * definition, and nothing here derives a slug from the DISPLAY glyph.
 *
 * Exported for unit testing.
 */
export function deriveSlugFromPicker(
	clicked: EmojiClickData,
	catalog: HomeReactionsData['catalog'],
	local: readonly LocalReactionAggregate[] = [],
): string | null {
	for (const entry of catalog) {
		if (entry.enabled && entry.codepoint === clicked.emoji) return entry.slug;
	}
	// The glyph itself is curated OFF — no alias path may mint a new
	// slug for it (the server refuses the same claim at write time).
	if (catalog.some((entry) => entry.codepoint === clicked.emoji && !entry.enabled)) return null;
	for (const chip of local) {
		if (chip.kind === 'emoji' && chip.codepoint === clicked.emoji) return chip.value;
	}
	const usable = (slug: string): boolean => {
		// A same-session chip already bound this slug to a DIFFERENT
		// glyph — two long-sequence picks that both fall back to e.g.
		// `family` must not collapse onto the first minted slug.
		if (
			local.some(
				(chip) => chip.kind === 'emoji' && chip.value === slug && chip.codepoint !== clicked.emoji,
			)
		)
			return false;
		const claimed = catalog.find((entry) => entry.slug === slug);
		return !claimed || (claimed.enabled && claimed.codepoint === clicked.emoji);
	};
	const unified = `u_${clicked.unified.toLowerCase().replaceAll('-', '_')}`;
	const verdict = classifySlugCandidate(unified, EMOJI_SLUG_GRAMMAR);
	if (verdict.ok && usable(verdict.slug)) return verdict.slug;
	for (const name of clicked.names) {
		const nameVerdict = classifySlugCandidate(name, EMOJI_SLUG_GRAMMAR);
		if (nameVerdict.ok && usable(nameVerdict.slug)) return nameVerdict.slug;
	}
	return null;
}

/**
 * Skeleton placeholder rendered inside the picker slot during SSR
 * and during the lazy chunk load. Sized to match the mounted picker
 * (`height={420}`) so the dialog's content area does not jump after
 * hydration. The border colour matches the modal's
 * `--epr-picker-border-color` override (see `PickerModal`) so the
 * skeleton and the picker read as the same surface.
 */
function PickerSkeleton() {
	return (
		<div
			aria-hidden="true"
			data-testid="home-reactions-picker-skeleton"
			className={css({
				width: 'full',
				height: '420px',
				borderRadius: 'md',
				borderWidth: '1px',
				borderStyle: 'solid',
				borderColor: 'border.strong',
				// Issue #887 — `bg.muted` was never a registered token, so
				// Panda emitted the literal `background-color: bg.muted`
				// (invalid CSS) and the skeleton rendered on the dialog
				// canvas with only its hairline. The placeholder now sits
				// in the sunken well the 4-step surface ladder reserves
				// for exactly this "not yet filled in" state.
				backgroundColor: 'bg.subtle',
			})}
		/>
	);
}

interface PickerModalProps {
	/** Controlled open state — drives `dialog.showModal()` / `close()`. */
	open: boolean;
	onClose: () => void;
	onSelect: (clicked: EmojiClickData) => void;
}

/**
 * Native `<dialog>` modal hosting the emoji picker. The dialog is
 * always mounted so React keeps a stable node for the lazy chunk to
 * hydrate into; visibility is owned by the browser (closed by default
 * until `showModal()` is called).
 *
 * Exported so the keyboard contract can be measured where the picker
 * renders without the reactions feature being enabled: the
 * `/design-system` fixture (Issue #394) mounts this component, so the
 * dialog's focus trap and its Escape hand-back are checked in Chromium
 * even in a deployment that has no home consumer API key.
 */
export function PickerModal({ open, onClose, onSelect }: PickerModalProps) {
	const dialogRef = useRef<HTMLDialogElement>(null);

	useEffect(() => {
		const dialog = dialogRef.current;
		if (!dialog) return;
		if (open && !dialog.open) {
			dialog.showModal();
		} else if (!open && dialog.open) {
			dialog.close();
		}
	}, [open]);

	const handleSelect = (clicked: EmojiClickData) => {
		onSelect(clicked);
		onClose();
	};

	// Backdrop click — the dialog element itself is the click target
	// for clicks outside the inner content. The keyboard equivalent of
	// that gesture is the Escape handler below.
	const handleBackdropMouseDown = (event: React.MouseEvent<HTMLDialogElement>) => {
		if (event.target === dialogRef.current) onClose();
	};

	// Escape closes the picker.
	//
	// A native `<dialog>` turns Escape into a `cancel` event by itself,
	// so this handler was considered redundant. It is not: the picker's
	// search `<input>` takes the Escape key and calls
	// `preventDefault()` on it, which cancels the browser's close
	// request before the `cancel` event is dispatched. The dialog
	// therefore stayed open with the keyboard — the only way out was a
	// backdrop click (WCAG 2.2 SC 2.1.1 Keyboard / SC 2.1.2 No Keyboard
	// Trap). Issue #394's keyboard regression spec found this.
	//
	// Handling the key on the `<dialog>` itself keeps the contract
	// inside this component: the handler runs during the bubble phase,
	// so it still fires after the picker consumed the key.
	const handleKeyDown = (event: React.KeyboardEvent<HTMLDialogElement>) => {
		if (event.key !== 'Escape') return;
		event.preventDefault();
		onClose();
	};

	return (
		<dialog
			ref={dialogRef}
			aria-label="Add a reaction"
			onClose={onClose}
			onKeyDown={handleKeyDown}
			onClick={handleBackdropMouseDown}
			className={css({
				// Native <dialog> UA stylesheet already centers the
				// element via `position: fixed; inset: 0; margin: auto`,
				// but we restate the explicit positioning so cross-
				// browser quirks (and any future CSS reset that
				// touches `dialog`) cannot desync our intent.
				position: 'fixed',
				inset: '0',
				margin: 'auto',
				border: 'none',
				padding: '0',
				backgroundColor: 'transparent',
				color: 'text.default',
				// `maxWidth` and `width` use literal `rem` values because
				// Panda's spacing scale tops out at `96` (24rem); passing
				// a non-token numeric like `'120'` would compile to
				// `120px` and crush the picker into a 3-emoji-wide
				// column (visitor feedback: "おかしなところに表示され
				// るし極端に縦長").
				maxWidth: '30rem',
				width: 'calc(100vw - 32px)',
				maxHeight: 'min(560px, 85vh)',
				height: 'auto',
				borderRadius: 'lg',
				'&::backdrop': {
					backgroundColor: 'rgba(0, 0, 0, 0.45)',
				},
			})}
		>
			<div
				className={css({
					display: 'flex',
					flexDirection: 'column',
					overflow: 'hidden',
					borderRadius: 'lg',
					// The picker library draws its own 1px border via
					// `--epr-picker-border-color`; we let it serve as
					// the modal border so the picker and the dialog
					// read as one surface (no doubled hairline). The
					// picker's default #e7e7e7 is too light against
					// bg.canvas, so we override the CSS variable to
					// `border.strong` instead of stacking another
					// border on the wrapper.
					'--epr-picker-border-color': 'colors.border.strong',
					backgroundColor: 'bg.canvas',
					// Picker's internal `.epr-body` is the only
					// scrollable element. Style its scrollbar to
					// match the editorial palette: thin, rounded,
					// brand-aware thumb. Firefox uses the
					// `scrollbar-*` longhands; WebKit/Blink fall
					// through to the pseudo-element rules below.
					'& .epr-body': {
						scrollbarWidth: 'thin',
						scrollbarColor: '{colors.border.strong} transparent',
					},
					'& .epr-body::-webkit-scrollbar': {
						width: '8px',
						height: '8px',
					},
					'& .epr-body::-webkit-scrollbar-track': {
						backgroundColor: 'transparent',
					},
					'& .epr-body::-webkit-scrollbar-thumb': {
						backgroundColor: '{colors.border.strong}',
						borderRadius: '999px',
						border: '2px solid transparent',
						backgroundClip: 'padding-box',
					},
					'& .epr-body::-webkit-scrollbar-thumb:hover': {
						backgroundColor: '{colors.text.muted}',
						backgroundClip: 'padding-box',
					},
				})}
			>
				<Suspense fallback={<PickerSkeleton />}>
					<EmojiPicker
						onEmojiClick={handleSelect}
						emojiStyle={EMOJI_STYLE_NATIVE}
						theme={THEME_AUTO}
						skinTonesDisabled
						searchPlaceholder="thumbs_up や :smile: などで検索"
						lazyLoadEmojis
						width="100%"
						height={420}
						previewConfig={{ showPreview: false }}
					/>
				</Suspense>
			</div>
		</dialog>
	);
}

/**
 * Local aggregate shape — the server-facing `ReactionAggregate`
 * (`kind`, `value`, `count`) plus an optional `codepoint` captured at
 * click time so the chip can render the actual glyph even before the
 * server-side auto-register lands the slug in `data.catalog`.
 *
 * `codepoint` is **client-side only**. It is never sent to the
 * server — the picker-to-catalog contract flows through the dedicated
 * `codepoint` field on `addHomeReaction`'s input schema.
 */
type LocalReactionAggregate = ReactionAggregate & { codepoint?: string };

interface ReactionChipProps {
	pending: boolean;
	chip: LocalReactionAggregate;
	/** Resolved visible glyph (catalog emoji, picker codepoint, or `:slug:` fallback). */
	glyph: string;
	/** `true` when this visitor's own reaction set contains the chip. */
	pressed: boolean;
	onToggle: (source: HTMLButtonElement) => void;
}

/**
 * One recorded-reaction chip. A toggle, not a `Button` — its content
 * is an emoji glyph plus a count, which the Button primitive's
 * fixed-width icon slot and per-character label split cannot express
 * — but it renders the same `[data-btn-*]` DOM contract and drives
 * the same `useControlHoverMotion` choreography, so it gets the
 * identical fill sweep, glyph wave, press and float shadow. Its
 * frame is an inner overlay for the same reason `secondary`'s is:
 * a layout border would leave a rim the sweep cannot reach.
 */
function ReactionChip({ chip, glyph, pressed, pending, onToggle }: ReactionChipProps) {
	const hover = useControlHoverMotion();
	return (
		<button
			ref={hover.rootRef}
			type="button"
			onClick={(event) => onToggle(event.currentTarget)}
			aria-disabled={pending}
			aria-label={`${glyph}（${chip.value}） ${chip.count}件`}
			title={`:${chip.value}:`}
			aria-pressed={pressed}
			onPointerEnter={hover.onPointerEnter}
			onPointerLeave={hover.onPointerLeave}
			className={css(REACTION_CONTROL_CHROME, CHIP_PRESSED, {
				// `flexShrink: 0` keeps a wrapped chip whole instead of
				// squeezing it; the wrap props let a long `:slug:`
				// fallback break inside the chip at 320px/200% type.
				flexShrink: '0',
				maxWidth: '100%',
				overflowWrap: 'anywhere',
				minWidth: '0',
				_hover: {
					animationName: 'buttonPop',
					animationDuration: '200ms',
					animationTimingFunction: 'ease-out',
				},
			})}
		>
			<ControlFillLayer />
			<ControlFrameLayer />
			<span
				data-btn-icon
				aria-hidden="true"
				className={css({
					position: 'relative',
					display: 'inline-flex',
					alignItems: 'center',
					justifyContent: 'center',
					transformOrigin: 'center',
				})}
			>
				{glyph}
			</span>
			<span className={css(noteMonoSm, CONTROL_LABEL_CLIP)}>
				{/* The count is one wave unit — a numeric readout, not
				    label text, so it is not split per digit. */}
				<span data-btn-char className={css({ display: 'inline-block' })}>
					{chip.count}
				</span>
			</span>
		</button>
	);
}

/**
 * The "add reaction" control — deliberately NOT the Button primitive:
 * it shares `REACTION_CONTROL_CHROME` and the `[data-btn-*]` contract
 * verbatim so it is visually indistinguishable from a chip family
 * member (same radius, padding, weight, hairline frame, shadow and
 * hover choreography), differing only in content: the face+`+` glyph
 * in the icon slot. The accessible name carries the purpose; no
 * visible text label, which read as a generic "add" affordance.
 */
function AddReactionButton({ onOpen, pending }: { onOpen: () => void; pending: boolean }) {
	const hover = useControlHoverMotion();
	return (
		<button
			ref={hover.rootRef}
			type="button"
			onClick={onOpen}
			aria-label={ADD_REACTION_LABEL}
			aria-haspopup="dialog"
			aria-disabled={pending}
			data-testid="home-reactions-open-picker"
			onPointerEnter={hover.onPointerEnter}
			onPointerLeave={hover.onPointerLeave}
			className={css(REACTION_CONTROL_CHROME, {
				maxWidth: '100%',
				minWidth: '0',
				_hover: {
					animationName: 'buttonPop',
					animationDuration: '200ms',
					animationTimingFunction: 'ease-out',
				},
			})}
		>
			<ControlFillLayer />
			<ControlFrameLayer />
			<span
				data-btn-icon
				aria-hidden="true"
				className={css({
					position: 'relative',
					display: 'inline-flex',
					alignItems: 'center',
					justifyContent: 'center',
					transformOrigin: 'center',
				})}
			>
				<AddReactionGlyph />
			</span>
		</button>
	);
}

/**
 * Melty, the guestbook's host, leaning on the card's bottom-left
 * corner — an independent overlay, NOT a flow item, so the footnote
 * row keeps its own geometry and she simply rises behind it. Rendered
 * before the content so chips and the note paint above her. The
 * negative offsets put ~13 px of her past the card's left border and
 * ~37 px below its bottom edge.
 *
 * The overflow-hidden box only crops the sprite STRIP to one frame
 * (the idle sheet is six frames wide); it is not a size constraint.
 * The `petIdle` loop plays unconditionally (Issue #1534).
 */
function MeltyOnCard() {
	return (
		<div
			data-pet-illustration=""
			aria-hidden="true"
			className={css({
				position: 'absolute',
				left: { base: '-12px', md: '-16px' },
				bottom: { base: '-23px', md: '-40px' },
				width: { base: '76px', md: '130px' },
				height: { base: '82px', md: '140px' },
				overflow: 'hidden',
				pointerEvents: 'none',
			})}
		>
			<img
				src="/pets/melty/idle.webp"
				alt=""
				aria-hidden="true"
				draggable={false}
				// Issue #487 lazy-media contract: every `<img>` on home
				// declares its loading mode; Melty sits in the card's
				// footnote row, below the fold.
				loading="lazy"
				decoding="async"
				className={cx(
					css({
						display: 'block',
						height: '100%',
						maxWidth: 'none',
					}),
					css({ animation: 'petIdle 3000ms steps(6, jump-none) infinite' }),
				)}
			/>
		</div>
	);
}

export interface ComputeToggleInput {
	currentViewerReactions: readonly { kind: 'emoji' | 'image'; value: string }[];
	currentAggregates: readonly LocalReactionAggregate[];
	kind: ReactionAggregate['kind'];
	value: string;
	codepoint?: string;
}

export interface ComputeToggleOutput {
	/** Which server call the click handler should fire. */
	action: 'add' | 'remove';
	/** Next `viewer_reactions` snapshot — mirrors the optimistic state after this click. */
	nextViewerReactions: readonly { kind: 'emoji' | 'image'; value: string }[];
	/** Next `aggregates` snapshot — mirrors the optimistic chip layout after this click. */
	nextAggregates: readonly LocalReactionAggregate[];
}

/**
 * Pure toggle state machine — extracted from the widget so the
 * ADD → REMOVE → ADD interaction can be unit-tested without a DOM.
 *
 * Toggle decision uses the visitor's own reaction set, NOT the
 * public aggregate count. The aggregate count is "everyone's total"
 * — a second visitor to click an emoji a prior visitor reacted with
 * sees `count > 0` but has never reacted with it themselves.
 * Sending DELETE then would optimistically decrement and bounce
 * back on the next reload (P1 review finding).
 *
 * Optimistic aggregate mutation:
 *   - remove → decrement matching chip; drop the chip if its count
 *     hits 0 (the upstream API never surfaces count=0 chips).
 *   - add → INCREMENT matching chip if it already exists from
 *     another visitor's reaction; otherwise APPEND with count=1 +
 *     picker-supplied codepoint. The previous widget code APPENDED
 *     unconditionally, which produced a duplicate chip when the
 *     emoji was already in the aggregate (P1 review finding — the
 *     chip count went `…5, 1` instead of `…6`).
 */
export function computeToggleState(input: ComputeToggleInput): ComputeToggleOutput {
	const exists = input.currentViewerReactions.some(
		(r) => r.kind === input.kind && r.value === input.value,
	);
	if (exists) {
		return {
			action: 'remove',
			nextViewerReactions: input.currentViewerReactions.filter(
				(r) => !(r.kind === input.kind && r.value === input.value),
			),
			nextAggregates: input.currentAggregates
				.map((a) =>
					a.kind === input.kind && a.value === input.value ? { ...a, count: a.count - 1 } : a,
				)
				.filter((a) => a.count > 0),
		};
	}
	const alreadyInAggregate = input.currentAggregates.find(
		(a) => a.kind === input.kind && a.value === input.value,
	);
	const nextAggregates = alreadyInAggregate
		? input.currentAggregates.map((a) =>
				a.kind === input.kind && a.value === input.value ? { ...a, count: a.count + 1 } : a,
			)
		: [
				...input.currentAggregates,
				{ kind: input.kind, value: input.value, count: 1, codepoint: input.codepoint },
			];
	return {
		action: 'add',
		nextViewerReactions: [
			...input.currentViewerReactions,
			{ kind: input.kind, value: input.value },
		],
		nextAggregates,
	};
}

/**
 * Visitor-facing copy for a failed mutation (Issue #456).
 *
 * The upstream write endpoints answer `429 { error: 'rate_limited' }`
 * once the consumer principal exhausts `RATE_LIMIT_WRITE`; the server
 * fns translate that into the typed `reason` union in `load.ts`. The
 * visitor should be told the one actionable thing — wait for the
 * advertised retry window and click again — instead of reading the
 * machine code the transport happens to use.
 *
 * `Retry-After` is the fixed window (`RATE_LIMIT_RETRY_AFTER_SECONDS`
 * = `RATE_LIMITS[…].period`, 60s), so "1分後" is the honest advice.
 * That equality is asserted for the header constant in
 * `src/http/middleware/rate-limit.test.ts`, but the visitor copy
 * itself is hand-written: `home → http` is a type-only edge
 * (AGENTS.md §3), so this obligation cannot import the boundary's
 * constant. A `period` change therefore has to touch this string too —
 * `docs/security/boundary/write-rate-limit.md` records that as an open design
 * decision rather than a settled contract.
 */
export const REACTION_ERROR_MESSAGES: Readonly<Record<string, string>> = Object.freeze({
	rate_limited: '短時間にまとめて反応が集中しています。1分後にもう一度お試しください。',
	invalid_body: 'このリアクションは受け付けられませんでした。別のものをお試しください。',
	api_key_unconfigured: 'リアクションは現在記録できません。時間をおいてお試しください。',
	actor_issued: '追加には Cookie が必要です。ブラウザの設定をご確認ください。',
	actor_missing: '記録時の Cookie が見つからないため、取り消せません。',
	upstream_error: 'リアクションの変更を確認できませんでした。',
});

/**
 * Map a mutation `reason` to the string the visitor reads. Unknown
 * reasons fall back to the generic failure copy so a future transport
 * code can never leak a raw identifier into the UI.
 *
 * Exported for unit testing.
 */
export function describeMutationError(reason: string | null | undefined): string {
	return (
		REACTION_ERROR_MESSAGES[reason ?? 'upstream_error'] ?? REACTION_ERROR_MESSAGES.upstream_error
	);
}

/**
 * The share row's contract: `undefined` keeps the target's default
 * (a disclosure on labelled targets, a bare row elsewhere); an object
 * names the disclosure label (`null` = share the page without one);
 * `null` removes the row entirely — used when there is no result to
 * distribute (an empty filtered catalogue).
 */
export interface ReactionShareSpec {
	readonly label: string | null;
}

// History restoration runs while the optional read is pending. Keep
// the card in the document and Share operable through all three states.
function ReactionCard({
	target,
	share,
	children,
}: { target: string; share?: ReactionShareSpec | null; children: ReactNode }) {
	const home = target === HOME_REACTIONS_TARGET;
	const shareSpec =
		share === undefined
			? {
					label:
						target === 'portfolio-list'
							? '表示中の一覧を共有'
							: target === 'contact-page'
								? 'このページを共有'
								: null,
				}
			: share;
	return (
		<div
			data-reactions-target={target}
			data-pet-safe-area=""
			className={
				home
					? css({
							position: 'relative',
							backgroundColor: 'bg.surface',
							borderRadius: 'lg',
							borderWidth: '1px',
							borderStyle: 'solid',
							borderColor: 'border.subtle',
							padding: { base: '4', md: '6' },
							display: 'flex',
							flexDirection: 'column',
							gap: '3',
						})
					: css({
							position: 'relative',
							display: 'flex',
							flexWrap: 'wrap',
							alignItems: 'center',
							gap: '3',
							minWidth: '0',
							paddingBlockEnd: { base: '16', md: '20' },
						})
			}
		>
			<MeltyOnCard />
			{home ? (
				children
			) : (
				<div
					className={css({
						flex: '1 1 12rem',
						minWidth: '0',
						minHeight: { base: '2.625rem', md: '8' },
					})}
				>
					{children}
				</div>
			)}
			{shareSpec === null ? null : (
				<div
					className={
						home
							? css({
									borderBlockStartWidth: '1px',
									borderBlockStartStyle: 'solid',
									borderColor: 'border.subtle',
									paddingTop: '3',
									paddingInlineStart: { base: '16', md: '104px' },
									minHeight: '12',
								})
							: css({ minWidth: '0', maxWidth: '100%' })
					}
				>
					{shareSpec.label ? (
						<details>
							<summary className={css(noteSansSm, { cursor: 'pointer', overflowWrap: 'anywhere' })}>
								{shareSpec.label}
							</summary>
							{target === 'contact-page' ? (
								<p className={css(noteSansSm, { marginBlock: '2' })}>
									本人への連絡は上のプロフィールから。ここではページのURLを共有します。
								</p>
							) : null}
							<PageShareRow />
						</details>
					) : (
						<PageShareRow />
					)}
				</div>
			)}
		</div>
	);
}

function ReactionStatus({ loading = false }: { loading?: boolean }) {
	return (
		<output
			className={css(noteSansSm, {
				display: 'flex',
				alignItems: 'center',
				minHeight: { base: '2.625rem', md: '8' },
				margin: '0',
			})}
		>
			{loading ? 'リアクションを読み込んでいます。' : UNAVAILABLE_MESSAGE}
		</output>
	);
}

// A parent finishing its intro must not replace a focused server-rendered
// button before hydration. The request and its target identify the boundary.
export const PageReactions = memo(function PageReactions({
	data,
	target,
	share,
}: { data: Promise<HomeReactionsData>; target: string; share?: ReactionShareSpec | null }) {
	return (
		<ReactionCard target={target} share={share}>
			<Await promise={data} fallback={<ReactionStatus loading />}>
				{(result) =>
					result.enabled && result.target_key === target ? (
						<ReactionControls key={target} data={result} />
					) : (
						<ReactionStatus />
					)
				}
			</Await>
		</ReactionCard>
	);
});

export function ReactionsWidget({ data }: ReactionsWidgetProps) {
	return (
		<ReactionCard target={data.target_key}>
			{data.enabled ? <ReactionControls key={data.target_key} data={data} /> : <ReactionStatus />}
		</ReactionCard>
	);
}

interface Selection {
	kind: ReactionAggregate['kind'];
	value: string;
	codepoint?: string;
}

type Feedback =
	| { state: 'pending' | 'confirmed'; glyph: string; action: 'add' | 'remove' }
	| { state: 'failed'; reason: string; retry?: Selection; attempt?: string };

function ReactionControls({ data }: ReactionsWidgetProps) {
	const [aggregates, setAggregates] = useState<readonly LocalReactionAggregate[]>(data.aggregates);
	const [viewerReactions, setViewerReactions] = useState(data.viewer_reactions);
	const [knownActor, setKnownActor] = useState(data.hasActor ?? data.viewer_reactions.length > 0);
	const [proposal, setProposal] = useState<Selection | null>(null);
	const [feedback, setFeedback] = useState<Feedback | null>(null);
	const [pickerOpen, setPickerOpen] = useState(false);
	const privacyNoteId = useId();
	const retryNoteId = useId();
	const field = useRef<HTMLFieldSetElement>(null);
	const proposalFocus = useRef<HTMLElement | null>(null);
	const inFlight = useRef(false);
	const pending = feedback?.state === 'pending';

	/**
	 * Resolve a chip to its visible glyph. The DB-backed catalog
	 * (`data.catalog`) is the canonical source; when the slug isn't
	 * there yet (visitor-driven auto-register hasn't landed on a
	 * subsequent page load), the picker-supplied codepoint carries the
	 * chip until the catalog catches up.
	 */
	const resolveChipGlyph = (chip: Selection): string => {
		if (chip.kind === 'emoji') {
			return resolveEmojiSlug(data.catalog, chip.value) ?? chip.codepoint ?? `:${chip.value}:`;
		}
		return '?';
	};

	// Close the picker immediately. Retain the confirmed count and selection
	// until the acknowledgement, so failure or a second tap cannot invert them.
	const toggleReaction = (
		choice: Selection,
		confirmed = false,
		focusTarget?: HTMLElement | null,
	) => {
		if (inFlight.current) return;
		const { action, nextAggregates, nextViewerReactions } = computeToggleState({
			currentViewerReactions: viewerReactions,
			currentAggregates: aggregates,
			...choice,
		});
		if (action === 'add' && !knownActor && !confirmed) {
			proposalFocus.current = focusTarget ?? null;
			setProposal(choice);
			return;
		}
		inFlight.current = true;
		const glyph = resolveChipGlyph(choice);
		const attempt = action === 'add' ? `${glyph} の追加` : `${glyph} の取り消し`;
		setFeedback({ state: 'pending', action, glyph });
		const submission = { target: data.target_key, ...choice };
		void withReactionDeadline(12000, async (signal) => {
			const request = { data: submission, signal };
			if (action === 'remove') return removeHomeReaction(request);
			const result = await addHomeReaction(request);
			// The first response only establishes the cookie. Try once with it,
			// then explain the requirement if the browser rejected it.
			return result?.reason === 'actor_issued' && !signal.aborted
				? addHomeReaction(request)
				: result;
		})
			.then((result) => {
				if (!result?.ok) {
					const reason = result?.reason ?? 'upstream_error';
					setFeedback({
						state: 'failed',
						reason,
						attempt,
						retry: reason === 'upstream_error' ? choice : undefined,
					});
					return;
				}
				// If the last count disappears, keep keyboard focus in this group.
				if (
					action === 'remove' &&
					!nextAggregates.some(
						(chip) => chip.value === choice.value && chip.kind === choice.kind,
					) &&
					field.current?.contains(document.activeElement)
				) {
					field.current
						.querySelector<HTMLButtonElement>('[aria-haspopup="dialog"]')
						?.focus({ preventScroll: true });
				}
				setAggregates(nextAggregates);
				setViewerReactions(nextViewerReactions);
				if (action === 'add') setKnownActor(true);
				setFeedback({ state: 'confirmed', action, glyph });
			})
			.catch(() => {
				widgetLogger.warn('reaction change unavailable');
				setFeedback({ state: 'failed', reason: 'upstream_error', retry: choice, attempt });
			})
			.finally(() => {
				inFlight.current = false;
			});
	};

	const handlePickerSelect = (clicked: EmojiClickData) => {
		const slug = deriveSlugFromPicker(clicked, data.catalog, aggregates);
		if (!slug) {
			setFeedback({ state: 'failed', reason: 'invalid_body' });
			return;
		}
		toggleReaction(
			{ kind: 'emoji', value: slug, codepoint: clicked.emoji },
			false,
			field.current?.querySelector<HTMLButtonElement>('[aria-haspopup="dialog"]'),
		);
	};

	const retry = feedback?.state === 'failed' && feedback.retry;
	return (
		<>
			<fieldset
				ref={field}
				aria-label={
					data.target_key === 'portfolio-list'
						? '作品一覧全体にリアクションを選ぶ'
						: 'リアクションを選ぶ'
				}
				aria-busy={pending}
				className={css({
					display: 'flex',
					flexWrap: 'wrap',
					gap: '2',
					border: 'none',
					padding: '0',
					margin: '0',
					minWidth: '0',
					alignItems: 'center',
				})}
			>
				{aggregates.map((chip) => (
					<ReactionChip
						key={`${chip.kind}:${chip.value}`}
						chip={chip}
						glyph={resolveChipGlyph(chip)}
						pending={pending}
						pressed={viewerReactions.some((r) => r.kind === chip.kind && r.value === chip.value)}
						onToggle={(source) =>
							toggleReaction(
								{ kind: chip.kind, value: chip.value, codepoint: chip.codepoint },
								false,
								source,
							)
						}
					/>
				))}
				<div
					className={css({
						display: 'flex',
						alignItems: 'center',
						gap: '1',
						marginInlineStart: 'auto',
						minWidth: '0',
						maxWidth: '100%',
						flexShrink: '0',
					})}
				>
					<AddReactionButton
						pending={pending}
						onOpen={() => {
							if (!inFlight.current) setPickerOpen(true);
						}}
					/>
					<span
						className={`group ${css({
							position: 'relative',
							display: 'inline-flex',
							alignItems: 'center',
							marginInlineStart: '1',
							verticalAlign: 'middle',
						})}`}
					>
						<a
							href={REACTION_STORAGE.href}
							aria-label="リアクションの記録について"
							aria-describedby={privacyNoteId}
							className={css(infoTooltipTrigger)}
						>
							<MaterialSymbol d={INFO_GLYPH_PATH} size={14} />
						</a>
						<span id={privacyNoteId} className={css(privacyTooltip)}>
							{REACTION_STORAGE.message}
						</span>
					</span>
				</div>
			</fieldset>
			{/* Announce one outcome. The chip retains its accessible count. Neither sharing nor the
			    picker button is part of the reaction result (#405). */}
			<output
				aria-live="polite"
				aria-atomic="true"
				className={
					feedback && feedback.state !== 'failed' ? css(noteSansSm) : css({ srOnly: true })
				}
			>
				{feedback && feedback.state !== 'failed'
					? feedback.action === 'add'
						? pending
							? `${feedback.glyph} を追加しています…`
							: `${feedback.glyph} を追加しました。`
						: pending
							? `${feedback.glyph} を取り消しています…`
							: `${feedback.glyph} を取り消しました。`
					: null}
			</output>
			{feedback?.state === 'failed' ? (
				<div className={css({ display: 'flex', alignItems: 'center', gap: '2', flexWrap: 'wrap' })}>
					<p
						role="alert"
						id={retryNoteId}
						className={css(noteSansSm, { overflowWrap: 'anywhere' })}
					>
						{feedback.attempt && retry
							? `${feedback.attempt}を確認できませんでした。`
							: describeMutationError(feedback.reason)}
					</p>
					{retry ? (
						<Button
							aria-describedby={retryNoteId}
							type="button"
							variant="secondary"
							size="sm"
							onClick={() => {
								field.current
									?.querySelector<HTMLButtonElement>('[aria-haspopup="dialog"]')
									?.focus({ preventScroll: true });
								toggleReaction(retry, true);
							}}
						>
							もう一度試す
						</Button>
					) : null}
				</div>
			) : null}

			<PickerModal
				open={pickerOpen}
				onClose={() => setPickerOpen(false)}
				onSelect={handlePickerSelect}
			/>
			{proposal ? (
				<ReactionStorageConfirmation
					glyph={resolveChipGlyph(proposal)}
					onCancel={() => {
						setProposal(null);
						proposalFocus.current?.focus({ preventScroll: true });
					}}
					onConfirm={() => {
						setProposal(null);
						proposalFocus.current?.focus({ preventScroll: true });
						toggleReaction(proposal, true);
					}}
				/>
			) : null}
		</>
	);
}
