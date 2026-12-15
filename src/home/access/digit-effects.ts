export interface InkSweep {
	color?: string;
	durationMs?: number;
	delayMs?: number;
	/** A second pass along the same clipped strokes, relative to the first. */
	trail?: { color: string; delayMs: number };
}

export interface DigitConstruction {
	/** Play on mount. When false, a click on the digit starts the build. */
	auto?: boolean;
	durationMs?: number;
	staggerMs?: number;
	guideColor?: string;
	vertexColor?: string;
	outlineColor?: string;
}

export interface DigitEffect {
	construction?: DigitConstruction;
	/** Ink sweep used by the construction fill and as the resting color. */
	fill?: InkSweep;
	/** Ink sweep played on pointer hover for that digit only. */
	hover?: InkSweep;
	/**
	 * Replay the construction fill on pointer hover: the completed
	 * contour holds as a stroked outline while the resting-color fill
	 * sweeps in along the digit's passes. Alternatives to `hover` —
	 * an effect picks one hover behaviour.
	 */
	hoverFill?: boolean;
}

const accent = 'var(--colors-accent-category-code, #1670db)';
const contrast = 'var(--colors-accent-category-design, #ed5925)';
const hoverInk: InkSweep = {
	color: contrast,
	durationMs: 380,
	trail: { color: accent, delayMs: 115 },
};

export const DIGIT_EFFECTS = {
	light: {},
	hover: { hover: hoverInk },
	construction: { construction: { auto: true } },
	counter: { construction: {}, hoverFill: true },
	special: {
		construction: {
			auto: true,
			guideColor: accent,
			vertexColor: contrast,
			staggerMs: 45,
		},
		fill: { color: contrast, trail: { color: accent, delayMs: 140 } },
		hover: { color: 'currentColor', durationMs: 420, trail: { color: accent, delayMs: 120 } },
	},
} satisfies Record<string, DigitEffect>;

export function milliseconds(value: number | undefined, fallback: number) {
	return value !== undefined && Number.isFinite(value) ? Math.max(0, value) : fallback;
}
