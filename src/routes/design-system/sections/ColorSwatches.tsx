import { css } from '../../../../styled-system/css';
import { StateMark } from '../../../editorial/primitives/StateMark';
import { semanticTokens } from '../../../editorial/semantic-tokens';
import { rawTokens } from '../../../editorial/tokens';

/**
 * ColorSwatches — the colour section of `/design-system`, rebuilt as a
 * specimen of direction III (「コンテンツ分類固定」) from
 * `docs/verification/design/direction-comparison-0-8-1.md`.
 *
 * Issue #812 (owner feedback, 2026-11-02). The previous version showed
 * every semantic token as a small swatch pair inside a near-white tile.
 * The owner's reading was that the white display frame took the
 * contrast away from the colour, that pure white must not be used as a
 * surface, and that changing only the hue of one identical shape is not
 * an expression — the composition itself had to change.
 *
 * The rebuilt section therefore does NOT catalogue tokens as colour
 * chips. It shows the three content-classification hues as three large
 * colour FIELDS — the colour itself is the surface — and carries the
 * classification with word, form (`StateMark` silhouette) and position.
 * The other two parts of direction III are on the same stage:
 *
 *   - status borrows a classification colour (never adds a fourth hue);
 *   - operations add no colour at all (ink).
 *
 * The full token set is still discoverable, but as a text ledger
 * (path + light / dark hex), so showing it cannot reintroduce a hue.
 * That keeps the concurrently-presented hue count at three.
 *
 * Appearances / contrast
 * ----------------------
 * Each classification field is the token's `base` value at the top and
 * its `_dark` value in the bottom band, so both appearances are visible
 * at once, as before. The ink on each field is chosen at render time by
 * contrast (the two candidates are the fixed light-appearance
 * `text.default` and `bg.surface` values), not by a hand-picked colour:
 * the dark steps of the category tokens are light pastels, so they must
 * take the ink, not the light label. The chosen ratio is emitted as
 * `data-contrast` so the verification script measures the rendered
 * value instead of asserting this comment.
 *
 * No raw palette value is introduced as a surface choice here: the
 * fields are resolved through `semantic-tokens.ts` → `tokens.ts`, and
 * the two ink candidates are resolved the same way. Inline hex is used
 * only for the FIXED appearance demonstration, the same showcase
 * decision the previous version documented for its panes.
 */

interface TokenEntry {
	path: string;
	label: string;
}

/**
 * Canonical catalog for the text ledger. Order is editorial, not
 * alphabetic — surface tokens first, then status, then category. The
 * order mirrors the table in `src/editorial/colors.md`.
 */
const TOKENS: ReadonlyArray<TokenEntry> = [
	{ path: 'bg.canvas', label: 'Canvas' },
	{ path: 'bg.surface', label: 'Surface' },
	{ path: 'bg.subtle', label: 'Subtle' },
	{ path: 'bg.accent', label: 'Accent fill' },
	{ path: 'bg.inverse', label: 'Inverse' },
	{ path: 'text.default', label: 'Default' },
	{ path: 'text.muted', label: 'Muted' },
	{ path: 'text.accent', label: 'Accent text' },
	{ path: 'text.inverse', label: 'Inverse' },
	{ path: 'border.subtle', label: 'Subtle' },
	{ path: 'border.strong', label: 'Strong' },
	{ path: 'border.focus', label: 'Focus ring' },
	{ path: 'accent.surface', label: 'Surface' },
	{ path: 'accent.interactive', label: 'Interactive' },
	{ path: 'accent.positive', label: 'Positive' },
	{ path: 'accent.negative', label: 'Negative' },
	{ path: 'accent.warning', label: 'Warning' },
	{ path: 'accent.category.design', label: 'Design' },
	{ path: 'accent.category.code', label: 'Code' },
	{ path: 'accent.category.writing', label: 'Writing' },
	{ path: 'accent.category.tool', label: 'Tool' },
];

type SemanticLeaf = {
	value?: string | { base?: string; _dark?: string };
};

function rawRefFromSemanticValue(value: string): string {
	const match = /^\{colors\.([^}]+)\}$/.exec(value);
	if (!match) {
		throw new Error(`Unsupported semantic color reference: ${value}`);
	}
	return match[1];
}

/**
 * Resolve a semantic path to its raw palette reference in each
 * appearance. Both bindings are mandatory: Issue #290's audit rule is
 * that every semantic token carries a meaningful `_dark` value, and
 * this function is where that rule is enforced for the showcase.
 */
function resolveSemanticRefs(path: string): { lightRef: string; darkRef: string } {
	let node: unknown = semanticTokens.colors;
	for (const segment of path.split('.')) {
		if (!node || typeof node !== 'object' || !(segment in node)) {
			throw new Error(`Unknown semantic color token: ${path}`);
		}
		node = (node as Record<string, unknown>)[segment];
	}

	const value = (node as SemanticLeaf).value;
	if (!value || typeof value === 'string') {
		throw new Error(`Semantic color token must declare { base, _dark }: ${path}`);
	}
	if (!value.base || !value._dark) {
		throw new Error(`Semantic color token has no _dark binding: ${path}`);
	}

	return {
		lightRef: rawRefFromSemanticValue(value.base),
		darkRef: rawRefFromSemanticValue(value._dark),
	};
}

function resolveHex(ref: string): string {
	const [family, step] = ref.split('.');
	const palette = rawTokens.colors[family as keyof typeof rawTokens.colors] as
		| Record<string, { value: string }>
		| undefined;
	return palette?.[step as string]?.value ?? '';
}

function resolvePair(path: string): { lightHex: string; darkHex: string } {
	const { lightRef, darkRef } = resolveSemanticRefs(path);
	return { lightHex: resolveHex(lightRef), darkHex: resolveHex(darkRef) };
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
	const value = hex.replace('#', '');
	return {
		r: Number.parseInt(value.slice(0, 2), 16),
		g: Number.parseInt(value.slice(2, 4), 16),
		b: Number.parseInt(value.slice(4, 6), 16),
	};
}

function relativeLuminance(hex: string): number {
	const { r, g, b } = hexToRgb(hex);
	const channel = (value: number) => {
		const s = value / 255;
		return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
	};
	return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function contrastRatio(a: string, b: string): number {
	const la = relativeLuminance(a);
	const lb = relativeLuminance(b);
	const [hi, lo] = la > lb ? [la, lb] : [lb, la];
	return (hi + 0.05) / (lo + 0.05);
}

/**
 * The two candidate inks are fixed light-appearance semantic values.
 * They are NOT appearance-following tokens on purpose: a field always
 * shows one fixed token value, so its label must be chosen for that
 * value, not for the page's current theme.
 */
const INK_CANDIDATES = [
	{ hex: resolvePair('text.default').lightHex, variant: 'dark' as const },
	{ hex: resolvePair('bg.surface').lightHex, variant: 'light' as const },
];

function pickInk(fieldHex: string): { hex: string; variant: 'dark' | 'light'; ratio: number } {
	let best = {
		hex: INK_CANDIDATES[0]?.hex ?? '#0f172a',
		variant: INK_CANDIDATES[0]?.variant ?? ('dark' as const),
		ratio: 0,
	};
	for (const candidate of INK_CANDIDATES) {
		const ratio = contrastRatio(fieldHex, candidate.hex);
		if (ratio > best.ratio) {
			best = { hex: candidate.hex, variant: candidate.variant, ratio };
		}
	}
	return { ...best, ratio: Number(best.ratio.toFixed(2)) };
}

const FAMILIES = [
	{
		id: 'design',
		label: 'design',
		token: 'accent.category.design',
		note: '作品の分類は slug から決定的に導く。同じ作品は常に同じ面。',
	},
	{
		id: 'code',
		label: 'code',
		token: 'accent.category.code',
		note: '分類は語と形が担う。色は補助で、単独では意味を持たせない。',
	},
	{
		id: 'writing',
		label: 'writing',
		token: 'accent.category.writing',
		note: '長文の面には色を敷かない。色は 1 語・1 行・1 印まで。',
	},
] as const;

type FamilyId = (typeof FAMILIES)[number]['id'];

const STATUS_SPECIMENS: ReadonlyArray<{
	family: FamilyId;
	mark: 'ok' | 'degraded' | 'unreachable';
	label: string;
	note: string;
}> = [
	{ family: 'design', mark: 'ok', label: 'Done', note: '分類 design の作品。完了は形と語で示す。' },
	{ family: 'code', mark: 'degraded', label: 'In progress', note: '分類 code の作品。進行中も hue を足さない。' },
	{ family: 'writing', mark: 'unreachable', label: 'Failed', note: '分類 writing の作品。失敗は形が担う。' },
];

export function ColorSwatches() {
	return (
		<>
			<ClassificationFields />
			<StatusBorrow />
			<OperationInk />
			<TokenLedger />
		</>
	);
}

function ClassificationFields() {
	return (
		<ul
			className={css({
				margin: '0',
				padding: '0',
				listStyle: 'none',
				display: 'grid',
				gridTemplateColumns: { base: '1fr', md: 'repeat(3, minmax(0, 1fr))' },
				// No gap: the fields are the composition. Adjacent hues are
				// separated by the colour change itself, never by a frame or
				// a white gutter.
				gap: '0',
			})}
		>
			{FAMILIES.map((family, index) => {
				const { lightHex, darkHex } = resolvePair(family.token);
				const onLight = pickInk(lightHex);
				const onDark = pickInk(darkHex);
				return (
					<li key={family.id} className={css({ minWidth: '0' })}>
						<article data-colour-family={family.id} data-coloured data-hue={family.id}>
							<div
								data-colour-field="light"
								data-contrast={onLight.ratio}
								className={css({
									display: 'grid',
									gridTemplateRows: 'auto 1fr auto auto',
									rowGap: '5',
									minHeight: { base: '16rem', md: '20rem' },
									paddingBlock: { base: '6', md: '8' },
									paddingInline: { base: '6', md: '8' },
								})}
								style={{ backgroundColor: lightHex, color: onLight.hex }}
							>
								<div
									className={css({
										display: 'flex',
										alignItems: 'center',
										justifyContent: 'space-between',
										gap: '4',
										fontFamily: 'mono',
										fontSize: 'xs',
										letterSpacing: '0.06em',
										textTransform: 'uppercase',
									})}
								>
									<span>{String(index + 1).padStart(2, '0')} · content classification</span>
									<StateMark kind={family.id} size="sm" />
								</div>
								<div
									className={css({
										display: 'flex',
										flexDirection: 'column',
										justifyContent: 'flex-end',
										gap: '3',
										minWidth: '0',
									})}
								>
									<span
										className={css({
											fontFamily: 'heading',
											fontSize: { base: '2xl', md: '3xl' },
											fontWeight: '700',
											lineHeight: '1.05',
											letterSpacing: '-0.02em',
										})}
									>
										{family.label}
									</span>
									<p
										className={css({
											margin: '0',
											maxWidth: '26rem',
											fontFamily: 'sans',
											fontSize: 'sm',
											lineHeight: '1.6',
										})}
									>
										{family.note}
									</p>
								</div>
								{/* The dark value is an INSET field, not a band on the
								    stage: the light field stays the plate's frame,
								    so the plate edge is always the saturated colour
								    and the two appearances are adjacent colours
								    inside one tile. */}
								<div
									data-colour-field="dark"
									data-contrast={onDark.ratio}
									className={css({
										display: 'flex',
										alignItems: 'baseline',
										justifyContent: 'space-between',
										gap: '4',
										paddingBlock: '3',
										paddingInline: '4',
										fontFamily: 'mono',
										fontSize: 'xs',
										whiteSpace: 'nowrap',
									})}
									style={{ backgroundColor: darkHex, color: onDark.hex }}
								>
									<span>dark</span>
									<code>{darkHex}</code>
								</div>
								<div
									className={css({
										display: 'flex',
										alignItems: 'baseline',
										justifyContent: 'space-between',
										gap: '4',
										fontFamily: 'mono',
										fontSize: 'xs',
										whiteSpace: 'nowrap',
									})}
								>
									<span className={css({ overflow: 'hidden', textOverflow: 'ellipsis' })}>
										{family.token}
									</span>
									<code>{lightHex}</code>
								</div>
							</div>
						</article>
					</li>
				);
			})}
		</ul>
	);
}

function StatusBorrow() {
	return (
		<section
			aria-labelledby="design-system-colour-status"
			className={css({
				display: 'flex',
				flexDirection: 'column',
				gap: '6',
				marginBlockStart: '10',
			})}
		>
			<header
				className={css({
					display: 'flex',
					flexDirection: 'column',
					gap: '1',
				})}
			>
				<h3 id="design-system-colour-status" className={specimenTitleClass}>
					状態 — 分類の色を借りる
				</h3>
				<p className={specimenNoteClass}>
					状態は形（StateMark）と語で示し、新しい hue を足しません。色はその作品の分類から借ります。
				</p>
			</header>
			<ul
				className={css({
					margin: '0',
					padding: '0',
					listStyle: 'none',
					display: 'grid',
					gridTemplateColumns: { base: '1fr', md: 'repeat(3, minmax(0, 1fr))' },
					columnGap: '6',
					rowGap: '6',
				})}
			>
				{STATUS_SPECIMENS.map((entry) => {
					const family = FAMILIES.find((item) => item.id === entry.family);
					if (!family) throw new Error(`Unknown family: ${entry.family}`);
					const { lightHex } = resolvePair(family.token);
					return (
						<li key={entry.label} className={css({ minWidth: '0' })}>
							<div
								aria-hidden="true"
								data-borrowed-family={entry.family}
								data-hue={entry.family}
								data-coloured
								className={css({ height: '2px', marginBlockEnd: '3' })}
								style={{ backgroundColor: lightHex }}
							/>
							<div className={css({ display: 'flex', flexDirection: 'column', gap: '2' })}>
								<span
									className={css({
										display: 'inline-flex',
										alignItems: 'center',
										gap: '2',
										fontFamily: 'sans',
										fontSize: 'md',
										fontWeight: '600',
										color: 'text.default',
									})}
								>
									<StateMark kind={entry.mark} size="sm" />
									{entry.label}
								</span>
								<p className={specimenNoteClass}>{entry.note}</p>
								<code
									className={css({
										fontFamily: 'mono',
										fontSize: 'xs',
										color: 'text.muted',
									})}
								>
									借用: {family.token}
								</code>
							</div>
						</li>
					);
				})}
			</ul>
		</section>
	);
}

function OperationInk() {
	return (
		<section
			aria-labelledby="design-system-colour-operation"
			className={css({
				display: 'grid',
				gridTemplateColumns: { base: '1fr', md: 'minmax(0, 1fr) auto' },
				columnGap: '6',
				rowGap: '4',
				alignItems: 'center',
				marginBlockStart: '10',
			})}
		>
			<header className={css({ display: 'flex', flexDirection: 'column', gap: '1' })}>
				<h3 id="design-system-colour-operation" className={specimenTitleClass}>
					操作 — 墨
				</h3>
				<p className={specimenNoteClass}>
					操作は墨のまま、画面ごとに操作の hue を増やしません。色が動くのはコンテンツ側だけです。
				</p>
			</header>
			<span
				data-element="cta-ink"
				className={css({
					display: 'inline-flex',
					alignItems: 'center',
					justifyContent: 'center',
					height: '10',
					paddingInline: '5',
					borderRadius: 'md',
					backgroundColor: 'bg.inverse',
					color: 'text.inverse',
					fontFamily: 'sans',
					fontSize: 'sm',
					fontWeight: '600',
					whiteSpace: 'nowrap',
				})}
			>
				Continue
			</span>
		</section>
	);
}

function TokenLedger() {
	return (
		<section
			aria-labelledby="design-system-colour-ledger"
			className={css({
				display: 'flex',
				flexDirection: 'column',
				gap: '4',
				marginBlockStart: '10',
			})}
		>
			<header className={css({ display: 'flex', flexDirection: 'column', gap: '1' })}>
				<h3 id="design-system-colour-ledger" className={specimenTitleClass}>
					Token 台帳
				</h3>
				<p className={specimenNoteClass}>
					色面として提示するのは分類の 3 系統だけです。全 semantic token の値はここで path と
					light / dark の hex で参照できます。
				</p>
			</header>
			<ul
				className={css({
					margin: '0',
					padding: '0',
					listStyle: 'none',
					display: 'grid',
					gridTemplateColumns: {
						base: 'minmax(0, 1fr)',
						sm: 'repeat(2, minmax(0, 1fr))',
						lg: 'repeat(3, minmax(0, 1fr))',
					},
					columnGap: '6',
					rowGap: '2',
				})}
			>
				{TOKENS.map((entry) => {
					const { lightHex, darkHex } = resolvePair(entry.path);
					return (
						<li
							key={entry.path}
							data-token-path={entry.path}
							className={css({
								display: 'grid',
								gridTemplateColumns: 'minmax(0, 1fr) auto',
								columnGap: '4',
								alignItems: 'baseline',
								minWidth: '0',
							})}
						>
							<code
								className={css({
									fontFamily: 'mono',
									fontSize: 'xs',
									color: 'text.default',
									whiteSpace: 'nowrap',
									overflow: 'hidden',
									textOverflow: 'ellipsis',
								})}
							>
								{entry.path}
							</code>
							<code
								className={css({
									fontFamily: 'mono',
									fontSize: 'xs',
									color: 'text.muted',
									whiteSpace: 'nowrap',
								})}
							>
								{lightHex} / {darkHex}
							</code>
						</li>
					);
				})}
			</ul>
		</section>
	);
}

const specimenTitleClass = css({
	margin: '0',
	fontFamily: 'mono',
	fontSize: 'xs',
	letterSpacing: '0.06em',
	textTransform: 'uppercase',
	color: 'text.muted',
});

const specimenNoteClass = css({
	margin: '0',
	fontFamily: 'sans',
	fontSize: 'sm',
	lineHeight: '1.6',
	color: 'text.muted',
});
