import { type ElementType, type ReactNode, useContext } from 'react';
import { css, cva, cx } from '../../../../styled-system/css';
import { cardFloatClass } from '../type/shared-styles.ts';
import {
	type FieldTone,
	type SectionTone,
	SectionToneContext,
	panelVariantAllowedOnTone,
	toneRebinds,
} from '../type/tone-styles.ts';

/**
 * Panel — the classified surface inside a section (ADR-0022 C-3,
 * layout-system.md §4.3).
 *
 * A Panel is never a section tone: it is one card / well / field
 * inside the section's grid. `variant` is the closed surface
 * vocabulary; callers never pick a background colour directly.
 * `field.*` variants re-bind ink to `mono.ink.onColour` inside the
 * panel subtree, the same mechanism `PageSection` uses for tones.
 *
 * The DEFAULT face is the Home card basis (Issue #1554): Home
 * hand-rolls its cards as flat `bg.surface` faces with `radius md`
 * (`radius sm` on small card frames), no hairline and no shadow —
 * see `src/routes/index.tsx` `WorkLink` / `WorkThumbnail` frames.
 * `frame` / `float` remain opt-in escape hatches whose values follow
 * Home usage; they no longer define the default card.
 *
 * Pairing contract (layout-system.md §4.3): `surface` / `subtle`
 * are valid only on tones that keep the page ladder and normal ink
 * (`ground` / `sunken` / `raised` / `field.tool`); `inverse` is
 * invalid inside a `tone="inverse"` section (plate-on-plate).
 *
 * The variant → surface map is a `cva` recipe, not a lookup record:
 * Panda resolves recipe variants statically, while a
 * `RECORD[prop]` indirection emits the class name with no rule
 * behind it — `field.*` cards rendered transparent until the map
 * moved here (Issue #1110).
 */

export type PanelVariant =
	| 'surface'
	| 'subtle'
	| 'plain'
	| 'inverse'
	| 'field.design'
	| 'field.code'
	| 'field.writing';

const panelRecipe = cva({
	base: {},
	variants: {
		variant: {
			surface: { backgroundColor: 'bg.surface' },
			subtle: { backgroundColor: 'bg.subtle' },
			plain: { backgroundColor: 'transparent' },
			// The ink plate inside a section — "this destination leaves
			// the site" as a card-scale statement (layout-system.md §4.2).
			inverse: { backgroundColor: 'bg.inverse' },
			'field.design': { backgroundColor: 'accent.field.design' },
			'field.code': { backgroundColor: 'accent.field.code' },
			'field.writing': { backgroundColor: 'accent.field.writing' },
		},
		// The closed padding set is the Home rhythm (Issue #1554): Home
		// spaces its sections and cards with gaps 1/2/3/4/6 and section
		// padding 6–10 at md (src/routes/index.tsx — grid `columnGap` 8
		// with `rowGap: '4'`, `paddingBlockStart: '6'`, card clusters at
		// gap 2/3). `16` / `24` / `32` sat outside that rhythm and had
		// no consumer, so the set is the rhythm, not a superset of it.
		padding: {
			'1': { padding: '1' },
			'2': { padding: '2' },
			'3': { padding: '3' },
			'4': { padding: '4' },
			'6': { padding: '6' },
			'10': { padding: '10' },
		},
		radius: {
			// Home pairs card radius md with radius sm on small
			// card-scale frames (src/routes/index.tsx WorkLink frame
			// span `borderRadius: 'md'`, WorkThumbnail frame
			// `borderRadius: 'sm'`), so the sm/md/lg ladder mirrors
			// that usage instead of an abstract size scale.
			sm: { borderRadius: 'sm' },
			md: { borderRadius: 'md' },
			lg: { borderRadius: 'lg' },
		},
	},
	// The default face IS the Home card: flat `bg.surface`, radius md,
	// Home-rhythm padding, no hairline, no shadow (Issue #1554) —
	// exactly what src/routes/index.tsx hand-rolls for WorkLink /
	// WorkThumbnail frames.
	defaultVariants: {
		variant: 'surface',
		padding: '6',
		radius: 'md',
	},
});

/**
 * Panel padding is the cva variant set — the Home rhythm steps
 * (Issue #1554), a strict subset of `FlowGap`.
 */
export type PanelPadding = '1' | '2' | '3' | '4' | '6' | '10';

/**
 * DS-3 frame expression (layout-system.md §4.4): the `border.subtle`
 * hairline. Home cards are hairline-free — the flat `bg.surface` face
 * IS the card there (src/routes/index.tsx WorkLink / WorkThumbnail
 * frames carry no border) — so `frame` stays opt-in, and its value
 * stays the one hairline token Home itself uses for rules
 * (`border.subtle`). Meaningful only on the page-ladder variants
 * (`surface` / `subtle` / `plain`) — a hairline over an `inverse`
 * plate or a `field.*` classification is decoration, not structure.
 */
const panelFrameClass = css({
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.subtle',
});

export interface PanelProps {
	variant?: PanelVariant;
	/** Inner spacing from the rhythm set (default `6` = 24px). */
	padding?: PanelPadding;
	/** Corner radius (default `md`). */
	radius?: 'sm' | 'md' | 'lg';
	/**
	 * DS-3 `frame`: draw the `border.subtle` hairline. Opt-in — the
	 * Home basis shows cards as flat faces with no hairline
	 * (Issue #1554) — for blocks that qualify as a card under
	 * layout-system.md §4.4 (interaction / state / classification /
	 * elevation) and need the enclosure on top of the flat face.
	 */
	frame?: boolean;
	/**
	 * DS-3 `float`: the shared card elevation shadow (no hover/active
	 * steps — a card lifts, it does not respond). Opt-in — Home cards
	 * carry no resting shadow (Issue #1554) — for interactive widgets
	 * that visually sit above the page ground.
	 */
	float?: boolean;
	as?: ElementType;
	className?: string;
	/** ARIA role for landmark/section panels (e.g. `note`). */
	role?: string;
	/** ARIA busy state for async panels. */
	'aria-busy'?: boolean | 'true' | 'false';
	children?: ReactNode;
	/** Pass-through `data-*` attributes for E2E/integration selectors. */
	[key: `data-${string}`]: string | number | boolean | undefined;
}

export function Panel({
	variant = 'surface',
	padding = '6',
	radius = 'md',
	frame = false,
	float = false,
	as,
	className,
	children,
	...rest
}: PanelProps) {
	const Tag: ElementType = as ?? 'div';
	const sectionTone = useContext(SectionToneContext);
	if (!panelVariantAllowedOnTone(sectionTone, variant)) {
		throw new Error(
			`Panel variant="${variant}" is not allowed inside PageSection tone="${sectionTone}" (layout-system.md §4.3)`,
		);
	}
	const tone: SectionTone =
		variant === 'inverse'
			? 'inverse'
			: variant.startsWith('field.')
				? (variant as FieldTone)
				: 'ground';
	const content = tone === 'ground' ? children : <div style={toneRebinds(tone)}>{children}</div>;
	return (
		<Tag
			{...rest}
			className={cx(
				panelRecipe({ variant, padding, radius }),
				frame && panelFrameClass,
				float && cardFloatClass,
				className,
			)}
		>
			{content}
		</Tag>
	);
}
