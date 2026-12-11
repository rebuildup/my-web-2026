import type { CSSProperties, ReactNode } from 'react';
import { css, cx } from '../../../styled-system/css';
import { focusRing } from '../primitives/type/shared-styles.ts';
import { BinderClip } from './decor';
import { WORKSHOP_INK_REBINDS } from './ink';
import { workshopTextures } from './surfaces/textures.ts';

/**
 * workshop/devices — the workshop-adjacent ABSTRACT devices.
 *
 * `artifact.tsx` turns content into a thing resting on the bench;
 * `shelf.tsx` builds the surfaces. This module holds the smaller
 * instruments the shop uses to LABEL and RULE the work: the engraved
 * stencil tag, the measuring-tape rule, the sparse peg field, the
 * perforated job ticket, the keyboard key cap, the material sample
 * row and the machined faceplate. Where the physical metaphor does
 * not fit a page (a spec binder, a machine face, a supplier
 * catalogue), these are the abstract devices that keep the page in
 * the same world without pretending to be furniture.
 *
 * Every device is decorative chrome around real content: labels are
 * `aria-hidden` unless they carry meaning the content does not
 * already state, fasteners never take focus, and all colour comes
 * from the `workshop.*` semantic pairs so dark/light stay honest.
 */

/* ------------------------------------------------------------------ */
/* StencilTag — the engraved nameplate                               */
/* ------------------------------------------------------------------ */

export interface StencilTagProps {
	children?: ReactNode;
	className?: string;
	style?: CSSProperties;
}

const stencilTagClassName = /*#__PURE__*/ css({
	position: 'relative',
	display: 'inline-flex',
	alignItems: 'center',
	paddingBlock: '1.5',
	paddingInline: '4',
	paddingInlineStart: '6',
	borderRadius: '2px',
	backgroundColor: 'workshop.metal',
	backgroundImage: workshopTextures.metalBrush,
	backgroundSize: '120px 120px',
	// Engraved, not printed: a light top edge and a dark seat, the way
	// a stamped metal tag catches the bench lamp.
	boxShadow:
		'inset 0 1px 0 rgba(255, 255, 255, 0.35), inset 0 -1px 0 rgba(11, 16, 32, 0.28), 0 2px 4px rgba(11, 16, 32, 0.22)',
	fontFamily: 'mono',
	fontSize: 'xs',
	fontWeight: '600',
	letterSpacing: '0.14em',
	textTransform: 'uppercase',
	lineHeight: '1.4',
	// `text.default` clears AA on `workshop.metal` in both
	// appearances (the ink contract in `ink.ts`); a literal near-black
	// would fail the dark-appearance step.
	color: 'text.default',
	// No `nowrap`: a long tag (the `/stack` tool-wall label) must be
	// allowed to break onto a second line on narrow viewports rather
	// than push the document wider than the screen (SC 1.4.10).
	maxWidth: '100%',
	textWrap: 'balance',
	// The rivet at the tag's hanging corner.
	'&::before': {
		content: '""',
		position: 'absolute',
		insetInlineStart: '2',
		top: '50%',
		width: '5px',
		height: '5px',
		marginTop: '-2.5px',
		borderRadius: 'full',
		// Rivet steel — same literal family `decor.tsx` uses for the
		// clip's metal (the semantic ramp has no second metal step).
		backgroundColor: '#454a51',
		boxShadow: 'inset 0 1px 1px rgba(11, 16, 32, 0.4)',
	},
});

/**
 * A stamped metal label — the shop's way of naming a tool, a panel
 * or a shelf section without adding a heading.
 */
export function StencilTag({ children, className, style }: StencilTagProps) {
	return (
		<span
			className={cx(stencilTagClassName, className)}
			style={{ ...WORKSHOP_INK_REBINDS, ...style }}
		>
			{children}
		</span>
	);
}

/* ------------------------------------------------------------------ */
/* RuleStrip — the measuring-tape graphic rule                        */
/* ------------------------------------------------------------------ */

export interface RuleStripProps {
	className?: string;
	style?: CSSProperties;
}

const ruleStripClassName = /*#__PURE__*/ css({
	height: '14px',
	borderBlockWidth: '1px',
	borderBlockStyle: 'solid',
	borderBlockColor: 'border.subtle',
	// Two tick layers: fine marks every 8px, heavy marks every 40px —
	// the same pair a steel rule prints. The colours are ink alphas so
	// the strip reads on paper, mat and wood alike.
	backgroundImage: [
		'repeating-linear-gradient(90deg, transparent 0 7px, rgba(46, 31, 18, 0.45) 7px 8px)',
		'repeating-linear-gradient(90deg, transparent 0 39px, rgba(46, 31, 18, 0.7) 39px 40px)',
	],
	backgroundSize: ['8px 6px', '40px 14px'],
	backgroundPosition: ['0 0', '0 0'],
	backgroundRepeat: 'no-repeat',
	_dark: {
		backgroundImage: [
			'repeating-linear-gradient(90deg, transparent 0 7px, rgba(246, 239, 223, 0.4) 7px 8px)',
			'repeating-linear-gradient(90deg, transparent 0 39px, rgba(246, 239, 223, 0.65) 39px 40px)',
		],
	},
});

/**
 * A measuring-tape rule — pure graphic separation. Always
 * `aria-hidden`: it marks a beat in the composition, it states no
 * measurement the content does not already carry.
 */
export function RuleStrip({ className, style }: RuleStripProps) {
	return <div aria-hidden="true" className={cx(ruleStripClassName, className)} style={style} />;
}

/* ------------------------------------------------------------------ */
/* PegField — the sparse hole field                                    */
/* ------------------------------------------------------------------ */

export interface PegFieldProps {
	className?: string;
	style?: CSSProperties;
}

const pegFieldClassName = /*#__PURE__*/ css({
	position: 'absolute',
	inset: '0',
	pointerEvents: 'none',
	backgroundImage: workshopTextures.pegboard,
	backgroundSize: '64px 64px',
	// Sparse enough to read as the wall BEHIND the work, not as a
	// second pegboard panel.
	opacity: '0.5',
});

/**
 * A quiet field of pegboard holes — the texture doing compositional
 * work as a backing plane, not a panel. Place inside a
 * `position: relative` parent; it never receives events and is
 * always `aria-hidden`.
 */
export function PegField({ className, style }: PegFieldProps) {
	return <div aria-hidden="true" className={cx(pegFieldClassName, className)} style={style} />;
}

/* ------------------------------------------------------------------ */
/* JobTicket — the perforated work-order slip                          */
/* ------------------------------------------------------------------ */

export interface JobTicketProps {
	children?: ReactNode;
	className?: string;
	style?: CSSProperties;
	/** Paper tone: `paper` (sheet) or `paperShade` (card stock). */
	tone?: 'paper' | 'paperShade';
	/** Slight resting tilt in degrees. Default `-0.8`. */
	tilt?: number;
	'data-testid'?: string;
}

const JOB_TICKET_TONE_CLASS: Record<NonNullable<JobTicketProps['tone']>, string> = {
	paper: css({ backgroundColor: 'workshop.paper' }),
	paperShade: css({ backgroundColor: 'workshop.paperShade' }),
};

const jobTicketTiltStyle = (tilt: number): CSSProperties =>
	({ '--ws-tilt': `${tilt}deg` }) as CSSProperties;

/**
 * A job ticket / work-order slip: paper stock with a perforated
 * stub edge (the dashed rule where the ticket tears from the pad)
 * and a binder clip at the top. Children keep their own semantics —
 * the ticket is a container, not a card.
 */
export function JobTicket({
	children,
	tone = 'paper',
	tilt = -0.8,
	className,
	style,
	'data-testid': testId,
}: JobTicketProps) {
	return (
		<div
			data-testid={testId}
			className={cx(
				css({
					position: 'relative',
					borderRadius: '2px',
					boxShadow: '0 10px 24px rgba(11, 16, 32, 0.22), 0 2px 6px rgba(11, 16, 32, 0.14)',
					padding: { base: '4', md: '5' },
					// Room for the perforation rule on the stub edge.
					paddingInlineStart: { base: '5', md: '7' },
					borderInlineStartWidth: '2px',
					borderInlineStartStyle: 'dashed',
					borderInlineStartColor: 'workshop.inkMuted',
					transform: { base: 'none', md: 'rotate(var(--ws-tilt, 0deg))' },
					transition: 'transform 160ms ease, box-shadow 160ms ease',
					_hover: {
						transform: { base: 'translateY(-2px)', md: 'rotate(0deg) translateY(-4px)' },
						boxShadow: '0 18px 34px rgba(11, 16, 32, 0.28), 0 4px 10px rgba(11, 16, 32, 0.16)',
					},
				}),
				JOB_TICKET_TONE_CLASS[tone],
				className,
			)}
			style={{ ...WORKSHOP_INK_REBINDS, ...jobTicketTiltStyle(tilt), ...style }}
		>
			<span
				aria-hidden="true"
				className={css({
					position: 'absolute',
					top: '-8px',
					left: '50%',
					transform: 'translateX(-50%)',
				})}
			>
				<BinderClip />
			</span>
			{children}
		</div>
	);
}

/* ------------------------------------------------------------------ */
/* KeyCap — the machine-face key                                        */
/* ------------------------------------------------------------------ */

export interface KeyCapProps {
	children?: ReactNode;
	className?: string;
	style?: CSSProperties;
	/**
	 * `decorative` marks the cap `aria-hidden` — for caps that dress a
	 * composition rather than label anything.
	 */
	decorative?: boolean;
}

const keyCapClassName = /*#__PURE__*/ css({
	display: 'inline-flex',
	alignItems: 'center',
	justifyContent: 'center',
	minWidth: '3rem',
	paddingBlock: '2',
	paddingInline: '3',
	borderRadius: '5px',
	backgroundColor: 'workshop.paper',
	// A key cap is a PLATE with a skirt: lit top, hard shadow under.
	boxShadow:
		'0 3px 0 rgba(11, 16, 32, 0.3), 0 6px 10px rgba(11, 16, 32, 0.2), inset 0 1px 0 rgba(255, 255, 255, 0.6)',
	fontFamily: 'mono',
	fontSize: 'xs',
	fontWeight: '600',
	letterSpacing: '0.06em',
	color: 'text.default',
	lineHeight: '1.3',
});

/**
 * A single key cap — the machine-face vocabulary. Use `decorative`
 * for caps that dress a hero or a faceplate; use real text content
 * when the cap IS the label.
 */
export function KeyCap({ children, className, style, decorative }: KeyCapProps) {
	return (
		<span
			aria-hidden={decorative || undefined}
			className={cx(keyCapClassName, className)}
			style={{ ...WORKSHOP_INK_REBINDS, ...style }}
		>
			{children}
		</span>
	);
}

/* ------------------------------------------------------------------ */
/* Faceplate — the machined control panel                              */
/* ------------------------------------------------------------------ */

export interface FaceplateProps {
	children?: ReactNode;
	className?: string;
	style?: CSSProperties;
	/** Engraved caption plate inside the panel's top edge. */
	label?: ReactNode;
}

const faceplateClassName = /*#__PURE__*/ css({
	position: 'relative',
	borderRadius: '6px',
	backgroundColor: 'workshop.metal',
	backgroundImage: workshopTextures.metalBrush,
	backgroundSize: '120px 120px',
	padding: '6',
	paddingBlockStart: '8',
	// Machined edge: lit bevel on top, deep seat underneath, and the
	// soft shadow of a panel standing off the bench.
	boxShadow:
		'inset 0 1px 0 rgba(255, 255, 255, 0.4), inset 0 -2px 6px rgba(11, 16, 32, 0.3), 0 12px 26px rgba(11, 16, 32, 0.28)',
});

const faceplateLabelClassName = /*#__PURE__*/ css({
	position: 'relative',
	display: 'inline-flex',
	alignItems: 'center',
	paddingBlock: '1',
	paddingInline: '3',
	marginBlockEnd: '4',
	borderRadius: '2px',
	backgroundColor: 'workshop.metalDark',
	boxShadow: 'inset 0 1px 2px rgba(11, 16, 32, 0.4)',
	fontFamily: 'mono',
	fontSize: 'xs',
	fontWeight: '600',
	letterSpacing: '0.14em',
	textTransform: 'uppercase',
	lineHeight: '1.4',
	color: 'text.default',
});

const faceplateScrewsClassName = /*#__PURE__*/ css({
	position: 'absolute',
	inset: '7px',
	pointerEvents: 'none',
	// Four corner screws as one multi-layer background — the `at`
	// coordinates are relative to the screw field's own box.
	backgroundImage:
		'radial-gradient(circle 3px at 2px 2px, #3f444a 96%, transparent 100%), radial-gradient(circle 3px at calc(100% - 2px) 2px, #3f444a 96%, transparent 100%), radial-gradient(circle 3px at 2px calc(100% - 2px), #3f444a 96%, transparent 100%), radial-gradient(circle 3px at calc(100% - 2px) calc(100% - 2px), #3f444a 96%, transparent 100%)',
	backgroundRepeat: 'no-repeat',
	_dark: {
		backgroundImage:
			'radial-gradient(circle 3px at 2px 2px, #1d2126 96%, transparent 100%), radial-gradient(circle 3px at calc(100% - 2px) 2px, #1d2126 96%, transparent 100%), radial-gradient(circle 3px at 2px calc(100% - 2px), #1d2126 96%, transparent 100%), radial-gradient(circle 3px at calc(100% - 2px) calc(100% - 2px), #1d2126 96%, transparent 100%)',
	},
});

/**
 * A machined faceplate — brushed metal, corner screws, an engraved
 * label strip. The workshop's "machine face": wrap a control
 * surface (a diagram, a panel of instruments) and it reads as
 * equipment rather than a document. Content sits on a raised inner
 * plane above the screws.
 */
export function Faceplate({ children, label, className, style }: FaceplateProps) {
	return (
		<div
			className={cx(faceplateClassName, className)}
			style={{ ...WORKSHOP_INK_REBINDS, ...style }}
		>
			<div aria-hidden="true" className={faceplateScrewsClassName} />
			<div className={css({ position: 'relative' })}>
				{label ? <p className={faceplateLabelClassName}>{label}</p> : null}
				{children}
			</div>
		</div>
	);
}

/* ------------------------------------------------------------------ */
/* MaterialSwatchRow — the spec binder's sample strip                  */
/* ------------------------------------------------------------------ */

interface MaterialSample {
	readonly id: string;
	readonly label: string;
	readonly note: string;
	readonly className: string;
}

/**
 * One class per stock — `css()` resolves the `{ base, _dark }`
 * texture pair per appearance, so the chip can never drift from the
 * pairing the pages use.
 */
const SWATCH_CHIP_CLASS: Record<string, string> = {
	wood: css({
		backgroundColor: 'workshop.bench',
		backgroundImage: workshopTextures.wood,
		backgroundSize: '240px 120px',
	}),
	'wood-pale': css({
		backgroundColor: 'workshop.benchPale',
		backgroundImage: workshopTextures.woodPale,
		backgroundSize: '240px 120px',
	}),
	mat: css({
		backgroundColor: 'workshop.mat',
		backgroundImage: workshopTextures.mat,
		backgroundSize: '48px 48px',
	}),
	pegboard: css({
		backgroundColor: 'workshop.benchPale',
		backgroundImage: workshopTextures.pegboard,
		backgroundSize: '96px 96px',
	}),
	cork: css({
		backgroundColor: 'workshop.cork',
		backgroundImage: workshopTextures.cork,
		backgroundSize: '140px 140px',
	}),
	graph: css({
		backgroundColor: 'workshop.paper',
		backgroundImage: workshopTextures.graph,
		backgroundSize: '24px 24px',
	}),
	metal: css({
		backgroundColor: 'workshop.metal',
		backgroundImage: workshopTextures.metalBrush,
		backgroundSize: '120px 120px',
	}),
};

const MATERIAL_SAMPLES: readonly MaterialSample[] = [
	{ id: 'wood', label: 'wood', note: 'bench / floor', className: SWATCH_CHIP_CLASS.wood },
	{
		id: 'wood-pale',
		label: 'wood pale',
		note: 'shelf / counter',
		className: SWATCH_CHIP_CLASS['wood-pale'],
	},
	{ id: 'mat', label: 'cutting mat', note: 'work surface', className: SWATCH_CHIP_CLASS.mat },
	{ id: 'pegboard', label: 'pegboard', note: 'tool wall', className: SWATCH_CHIP_CLASS.pegboard },
	{ id: 'cork', label: 'cork', note: 'pinned wall', className: SWATCH_CHIP_CLASS.cork },
	{ id: 'graph', label: 'graph', note: 'notes / records', className: SWATCH_CHIP_CLASS.graph },
	{
		id: 'metal',
		label: 'brushed metal',
		note: 'tags / panels',
		className: SWATCH_CHIP_CLASS.metal,
	},
];

const swatchListClassName = css({
	display: 'grid',
	gridTemplateColumns: { base: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' },
	gap: '3',
	margin: '0',
	marginBlockStart: '4',
	padding: '0',
	listStyle: 'none',
});

const swatchChipClassName = css({
	position: 'relative',
	aspectRatio: '16 / 10',
	borderRadius: '3px',
	// Each chip carries BOTH the material colour step and its
	// generated texture — the same pairing the pages use, so the
	// sample can never drift from the stock it names.
	boxShadow: '0 4px 10px rgba(11, 16, 32, 0.18), inset 0 0 0 1px rgba(11, 16, 32, 0.12)',
});

const swatchLabelClassName = css({
	display: 'flex',
	alignItems: 'baseline',
	justifyContent: 'space-between',
	gap: '2',
	margin: '0',
	marginBlockStart: '1.5',
	fontFamily: 'mono',
	fontSize: 'xs',
	letterSpacing: '0.04em',
	color: 'text.muted',
});

/**
 * The material samples wall — one chip per workshop stock, texture
 * and colour step together, named in mono. The spec binder's answer
 * to "what is this page actually made of".
 */
export function MaterialSwatchRow({
	className,
	style,
}: { className?: string; style?: CSSProperties }) {
	return (
		<ul className={cx(swatchListClassName, className)} style={style}>
			{MATERIAL_SAMPLES.map((sample) => (
				<li key={sample.id}>
					<div aria-hidden="true" className={cx(swatchChipClassName, sample.className)} />
					<p className={swatchLabelClassName}>
						<span>{sample.label}</span>
						<span>{sample.note}</span>
					</p>
				</li>
			))}
		</ul>
	);
}

/* ------------------------------------------------------------------ */
/* Workshop action buttons — Proposal L's deep cutting-mat green CTA  */
/* ------------------------------------------------------------------ */

/**
 * Primary action button in Proposal L's signature deep workshop green
 * (`#1f5a47` with `#ffffff` ink, 7.86:1 contrast — exceeds WCAG AAA).
 * Used on Home, Portfolio browser, and Portfolio detail primary CTAs.
 */
export const workshopPrimaryActionClassName = /*#__PURE__*/ css({
	display: 'inline-flex',
	alignItems: 'center',
	justifyContent: 'center',
	gap: '2',
	minHeight: '11',
	paddingBlock: '2.5',
	paddingInline: '5',
	borderRadius: 'md',
	backgroundColor: '#1f5a47',
	color: '#ffffff',
	fontFamily: 'sans',
	fontSize: 'sm',
	fontWeight: '700',
	lineHeight: '1.2',
	textDecoration: 'none',
	whiteSpace: 'nowrap',
	cursor: 'pointer',
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: '#1f5a47',
	boxShadow: '0 2px 6px rgba(11, 16, 32, 0.18)',
	transition: 'background-color 140ms ease, transform 140ms ease',
	_hover: {
		backgroundColor: '#174536',
		borderColor: '#174536',
		color: '#ffffff',
	},
	_focusVisible: focusRing,
});

/**
 * Secondary outlined workshop action button — warm paper stock with a
 * crisp rule border so primary green CTAs stay unmistakably dominant.
 */
export const workshopSecondaryActionClassName = /*#__PURE__*/ css({
	display: 'inline-flex',
	alignItems: 'center',
	justifyContent: 'center',
	gap: '2',
	minHeight: '11',
	paddingBlock: '2.5',
	paddingInline: '5',
	borderRadius: 'md',
	backgroundColor: 'workshop.paper',
	color: 'text.default',
	fontFamily: 'sans',
	fontSize: 'sm',
	fontWeight: '600',
	lineHeight: '1.2',
	textDecoration: 'none',
	whiteSpace: 'nowrap',
	cursor: 'pointer',
	borderWidth: '1px',
	borderStyle: 'solid',
	borderColor: 'border.strong',
	transition: 'background-color 140ms ease, border-color 140ms ease',
	_hover: {
		backgroundColor: 'workshop.paperShade',
		color: 'text.default',
	},
	_focusVisible: focusRing,
});
