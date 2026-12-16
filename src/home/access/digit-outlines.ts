export const DIGIT_VIEW_BOX = '0 0 100 140';
export const DIGIT_INK_PASS_LIMIT = 3;

const DIGIT_GLYPH_LIMIT = 10;
const DIGIT_CONSTRUCTION_VERTEX_LIMIT = 32;

// Each outer edge is continuous, so the guide never draws seams across
// the filled face. Subsequent loops cut holes with the even-odd fill rule.
export const DIGIT_OUTLINES: Readonly<Record<string, string>> = {
	'0': 'M15 51 C15 27 28 15 50 15 C72 15 85 27 85 51 L85 89 C85 113 72 125 50 125 C28 125 15 113 15 89 Z M37 49 L37 91 C37 102 41 106 50 106 C59 106 63 102 63 91 L63 49 C63 38 59 34 50 34 C41 34 37 38 37 49 Z',
	'1': 'M19 38 L47 17 L66 17 L66 123 L43 123 L43 45 L19 62 Z',
	'2': 'M14 50 C14 27 28 15 50 15 C73 15 85 27 85 46 C85 60 79 69 65 82 L41 103 L86 103 L86 123 L14 123 L14 105 L50 70 C60 60 63 55 63 47 C63 38 59 34 50 34 C41 34 36 39 36 50 Z',
	'3': 'M15 17 L84 17 L84 35 L59 61 C76 63 86 73 86 91 C86 113 71 125 49 125 C26 125 13 112 13 91 L35 91 C35 101 40 106 49 106 C59 106 64 100 64 90 C64 80 59 75 48 75 L35 75 L35 60 L59 37 L15 37 Z',
	'4': 'M9 83 L49 17 L77 17 L77 81 L90 81 L90 100 L77 100 L77 123 L55 123 L55 100 L9 100 Z M31 81 L55 81 L55 40 Z',
	'5': 'M18 17 L82 17 L82 37 L37 37 L36 58 C40 54 47 52 54 52 C75 52 86 66 86 88 C86 112 72 125 49 125 C27 125 13 112 13 92 L35 92 C36 101 40 106 49 106 C59 106 64 100 64 88 C64 76 59 70 49 70 C42 70 38 73 35 78 L15 78 Z',
	'6': 'M49 17 L74 17 L47 56 C50 55 53 54 57 54 C75 54 86 68 86 88 C86 111 72 125 50 125 C28 125 14 111 14 89 C14 75 19 63 28 49 Z M36 89 C36 100 41 106 50 106 C59 106 64 100 64 89 C64 78 59 72 50 72 C41 72 36 78 36 89 Z',
	'7': 'M13 17 L87 17 L87 35 L49 123 L24 123 L63 37 L13 37 Z',
	'8': 'M15 45 C15 26 29 15 50 15 C71 15 85 26 85 45 C85 56 80 63 72 68 C82 73 87 81 87 93 C87 113 72 125 50 125 C28 125 13 113 13 93 C13 81 18 73 28 68 C20 63 15 56 15 45 Z M37 47 C37 56 42 60 50 60 C58 60 63 56 63 47 C63 38 58 33 50 33 C42 33 37 38 37 47 Z M35 92 C35 102 41 107 50 107 C59 107 65 102 65 92 C65 82 59 77 50 77 C41 77 35 82 35 92 Z',
	'9': 'M51 123 L26 123 L53 84 C50 85 47 86 43 86 C25 86 14 72 14 52 C14 29 28 15 50 15 C72 15 86 29 86 51 C86 65 81 77 72 91 Z M64 51 C64 40 59 34 50 34 C41 34 36 40 36 51 C36 62 41 68 50 68 C59 68 64 62 64 51 Z',
};

// Extended construction axes, compass circles (cx, cy, r) and the path
// swept by the fill mask. Only the original contour defines the silhouette.
// Each pass owns only its side of a junction. A brush may overshoot its
// endpoints for coverage without exposing a later stroke of the digit.
type InkPass = { sweep: string; clip?: string; end: number };
type Plan = [axes: string, circles: [number, number, number][], ink: string | InkPass[]];
const plans: Record<string, Plan> = {
	'0': [
		'M15 6V134 M85 134V6 M3 51H97 M97 89H3 M50 4V136 M37 28V112 M63 112V28',
		[
			[50, 50, 35],
			[50, 90, 35],
		],
		'M25 51 C25 15 75 15 75 51 V89 C75 130 25 130 25 89 V46',
	],
	'1': ['M3 50L63 5 M43 134V6 M66 5V134 M3 17H97 M97 123H3 M19 7V75', [], 'M10 58 L55 24 V134'],
	'2': [
		'M3 50H97 M50 4V79 M3 103H97 M97 123H3 M14 134V91 M6 113L65 55 M33 110L81 68 M86 135V91',
		[[50, 51, 36]],
		[
			{ sweep: 'M25 58 C25 12 75 18 75 46 Q75 63 56 78 L7 124', clip: 'M0 0H100V103H0Z', end: 420 },
			{ sweep: 'M12 113H90', clip: 'M0 102.5H100V140H0Z', end: 600 },
		],
	],
	'3': [
		'M3 17H97 M97 37H3 M84 5V46 M93 26L42 78 M3 91H97 M49 52V135 M35 48V103 M15 5V50 M25 75H65',
		[[49, 88, 37]],
		[
			{ sweep: 'M10 27H87', clip: 'M0 0H100V37H0Z', end: 155 },
			{ sweep: 'M78 29L30 77', clip: 'M0 36.5H100V61H0Z', end: 255 },
			{ sweep: 'M32 66 C91 61 83 115 49 115 Q24 115 24 83', clip: 'M0 60.5H100V140H0Z', end: 600 },
		],
	],
	'4': [
		'M3 93L55 7 M3 17H97 M77 134V5 M55 5V134 M3 81H97 M97 100H3 M9 70V114',
		[],
		[
			{ sweep: 'M65 8L11 96', clip: 'M0 0H80L55 40V81H0Z', end: 190 },
			{ sweep: 'M7 91H92', clip: 'M0 80.5H100V100H0Z', end: 360 },
			{ sweep: 'M66 15V125', clip: 'M55 0H100V140H55Z', end: 600 },
		],
	],
	'5': [
		'M3 17H97 M97 37H3 M82 6V51 M18 17L15 78 M3 78H47 M3 92H97 M49 45V134 M38 16L34 100 M54 40V67',
		[[49, 88, 37]],
		[
			{ sweep: 'M84 27H12', clip: 'M0 0H100V37H0Z', end: 160 },
			{ sweep: 'M27 35L25 80', clip: 'M0 36.5H38L36 78H0Z', end: 260 },
			{
				sweep: 'M24 71 C85 35 92 116 49 115 Q24 115 24 84',
				clip: 'M36 50H100V140H0V79H34Z',
				end: 600,
			},
		],
	],
	'6': [
		'M3 17H97 M83 4L38 69 M3 89H97 M50 45V135 M57 5L14 70',
		[
			[50, 89, 36],
			[50, 89, 14],
		],
		[
			{ sweep: 'M68 7L33 60 C15 90 27 115 53 115', clip: 'M0 0H88L49 56L50 89V140H0Z', end: 330 },
			{ sweep: 'M49 115 C88 115 81 49 38 66', clip: 'M45 53L48 89V140H100V53Z', end: 600 },
		],
	],
	'7': [
		'M3 17H97 M97 37H3 M13 6V54 M87 5V49 M93 21L44 135 M19 134L69 24 M3 123H97',
		[],
		[
			{ sweep: 'M10 27H89', clip: 'M0 0H100V37H0Z', end: 240 },
			{ sweep: 'M80 25L32 134', clip: 'M0 36.5H100V140H0Z', end: 600 },
		],
	],
	'8': [
		'M50 4V136 M3 45H97 M97 68H3 M3 93H97 M15 4V60 M87 76V132',
		[
			[50, 47, 32],
			[50, 92, 33],
		],
		[
			{ sweep: 'M50 68 C13 68 17 24 50 24 C83 24 87 68 48 68', clip: 'M0 0H100V68H0Z', end: 290 },
			{
				sweep: 'M50 68 C15 68 15 116 50 116 C85 116 85 68 48 68',
				clip: 'M0 67.5H100V140H0Z',
				end: 600,
			},
		],
	],
	'9': [
		'M3 123H97 M17 136L62 71 M3 51H97 M50 5V95 M43 135L86 70',
		[
			[50, 51, 36],
			[50, 51, 14],
		],
		[
			{
				sweep: 'M75 52 C75 16 25 16 25 52 C25 85 75 82 75 50',
				clip: 'M0 0H100V51H86Q83 78 53 84L40 90H0Z',
				end: 410,
			},
			{
				sweep: 'M75 50Q75 65 65 81L33 133',
				clip: 'M86 50Q83 77 52 83L0 106V140H100V50Z',
				end: 600,
			},
		],
	],
};

function construction(digit: string) {
	const [axes, circles, ink] = plans[digit];
	const passes: InkPass[] = typeof ink === 'string' ? [{ sweep: ink, end: 600 }] : ink;
	const rings = circles.map(
		([x, y, r]) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`,
	);
	const vertices = new Set<string>();
	const edges: string[] = [];
	let start = '';
	let previous = '';
	// The authored M/L/C/Z contours use absolute coordinates. Restart
	// each edge at its anchor so all joins grow independently, including Z.
	for (const command of DIGIT_OUTLINES[digit].match(/[MLCZ][^MLCZ]*/g) ?? []) {
		const end = command.startsWith('Z')
			? start
			: command.slice(1).trim().split(' ').slice(-2).join(' ');
		if (command.startsWith('M')) start = end;
		else if (previous !== end)
			edges.push(`M${previous}${command.startsWith('Z') ? `L${end}` : command.trim()}`);
		vertices.add(end);
		previous = end;
	}
	return {
		axes,
		rings: rings.join(''),
		passes: passes
			.map((pass, i) => ({ ...pass, start: passes[i - 1]?.end ?? 0 }))
			.slice(0, DIGIT_INK_PASS_LIMIT),
		points: [...vertices]
			.map((point) => `M${point}h0`)
			.slice(0, DIGIT_CONSTRUCTION_VERTEX_LIMIT)
			.join(''),
		edges: edges.join(''),
	};
}

export const DIGIT_PLANS = Object.fromEntries(
	Object.keys(DIGIT_OUTLINES)
		.map((digit) => [digit, construction(digit)] as const)
		.slice(0, DIGIT_GLYPH_LIMIT),
);
