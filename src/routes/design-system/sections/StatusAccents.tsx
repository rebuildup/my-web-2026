import { css } from '../../../../styled-system/css';
import { Badge } from '../../../editorial/primitives/Badge';
import { StateMark } from '../../../editorial/primitives/StateMark';

/**
 * StatusAccents — `positive / negative / warning` status specimens
 * paired with the four content-category treatments.
 *
 * Issue #812 (owner feedback, 2026-11-02): the previous version used
 * colour as the only difference between identical shapes — three
 * status headings painted in three hues, and four category cards whose
 * only difference was a 4px left-border hue. That is the "same shape,
 * only the hue changed" expression the owner rejected. The status and
 * category are now carried by form (`StateMark` silhouette) and word
 * first; colour is a secondary mark beside them, not the identifier.
 * The card chrome (white canvas fill, hairline outline) is gone, so
 * the section also stops using pure white as a surface.
 *
 * Tokens consumed:
 *
 *   - `accent.positive`              OK / live status mark.
 *   - `accent.negative`              error / unreachable status mark.
 *   - `accent.warning`               degraded status mark.
 *   - `accent.category.{design,code,writing,tool}`
 *                                   content-category mark.
 */

export function StatusAccents() {
	return (
		<div
			className={css({
				display: 'flex',
				flexDirection: 'column',
				gap: '10',
			})}
		>
			<StatusRow />
			<CategoryRow />
		</div>
	);
}

function StatusRow() {
	const entries: ReadonlyArray<StatusEntry> = [
		{
			token: 'accent.positive',
			role: 'OK / live',
			label: 'Live',
			note: 'Running, healthy, available — shown by the disc and the word.',
			tone: 'positive',
			mark: 'ok',
		},
		{
			token: 'accent.negative',
			role: 'Error / unreachable',
			label: 'Error',
			note: 'Service down, build failed — shown by the cross and the word.',
			tone: 'negative',
			mark: 'unreachable',
		},
		{
			token: 'accent.warning',
			role: 'Degraded',
			label: 'Degraded',
			note: 'Partially healthy, needs attention — shown by the triangle.',
			tone: 'warning',
			mark: 'degraded',
		},
	];
	return (
		<section
			aria-label="Status badges"
			className={css({
				display: 'flex',
				flexDirection: 'column',
				gap: '3',
				paddingBlock: '4',
			})}
		>
			<header
				className={css({
					display: 'flex',
					flexDirection: 'column',
					gap: '1',
				})}
			>
				<span
					className={css({
						fontFamily: 'mono',
						fontSize: 'xs',
						letterSpacing: '0.06em',
						textTransform: 'uppercase',
						color: 'text.muted',
					})}
				>
					Status
				</span>
				<p
					className={css({
						margin: '0',
						fontFamily: 'sans',
						fontSize: 'sm',
						color: 'text.muted',
					})}
				>
					Three status accents — positive / negative / warning. The state is carried by
					the mark and the word; the colour is a secondary mark beside them, never the
					identifier.
				</p>
			</header>
			<ul
				className={css({
					margin: '0',
					padding: '0',
					listStyle: 'none',
					display: 'grid',
					gridTemplateColumns: { base: '1fr', md: 'repeat(3, minmax(0, 1fr))' },
					gap: '4',
				})}
			>
				{entries.map((entry) => (
					<li key={entry.token}>
						<StatusTile entry={entry} />
					</li>
				))}
			</ul>
		</section>
	);
}

interface StatusEntry {
	token: string;
	role: string;
	label: string;
	note: string;
	tone: 'positive' | 'negative' | 'warning';
	mark: 'ok' | 'unreachable' | 'degraded';
}

const STATUS_FG = {
	positive: css({ color: 'accent.positive' }),
	negative: css({ color: 'accent.negative' }),
	warning: css({ color: 'accent.warning' }),
};

function StatusTile({ entry }: { entry: StatusEntry }) {
	return (
		<article
			className={css({
				display: 'flex',
				flexDirection: 'column',
				gap: '3',
				paddingBlock: '2',
			})}
			data-status-token={entry.token}
		>
			<header
				className={css({
					display: 'flex',
					alignItems: 'center',
					gap: '2',
				})}
			>
				<Badge tone="neutral">{entry.role}</Badge>
			</header>
			<h3
				className={css({
					margin: '0',
					display: 'flex',
					alignItems: 'center',
					gap: '2',
					fontFamily: 'heading',
					fontSize: 'xl',
					fontWeight: '700',
					color: 'text.default',
					letterSpacing: '-0.01em',
				})}
			>
				<span className={STATUS_FG[entry.tone]}>
					<StateMark kind={entry.mark} size="sm" />
				</span>
				{entry.label}
			</h3>
			<p
				className={css({
					margin: '0',
					fontFamily: 'sans',
					fontSize: 'sm',
					lineHeight: '1.6',
					color: 'text.muted',
				})}
			>
				{entry.note}
			</p>
			<footer className={css({ marginBlockStart: 'auto', paddingBlockStart: '2' })}>
				<code
					className={css({
						fontFamily: 'mono',
						fontSize: 'xs',
						color: 'text.muted',
					})}
				>
					{entry.token}
				</code>
			</footer>
		</article>
	);
}

type CategoryFamily = 'design' | 'code' | 'writing' | 'tool';

interface CategoryEntry {
	token: `accent.category.${CategoryFamily}`;
	label: string;
	note: string;
	family: CategoryFamily;
}

/**
 * Per-family mark colour. The colour is applied to the StateMark only
 * (a secondary mark beside the word), never to the label text and
 * never to a border that substitutes shape for hue.
 */
const CATEGORY_MARK = {
	design: css({ color: 'accent.category.design' }),
	code: css({ color: 'accent.category.code' }),
	writing: css({ color: 'accent.category.writing' }),
	tool: css({ color: 'accent.category.tool' }),
} as const;

function CategoryRow() {
	const entries: ReadonlyArray<CategoryEntry> = [
		{
			token: 'accent.category.design',
			label: 'Design',
			note: '分類は diamond の形と語で示す。色は補助。',
			family: 'design',
		},
		{
			token: 'accent.category.code',
			label: 'Code',
			note: '分類は square の形と語で示す。色は補助。',
			family: 'code',
		},
		{
			token: 'accent.category.writing',
			label: 'Writing',
			note: '分類は stacked bars の形と語で示す。色は補助。',
			family: 'writing',
		},
		{
			token: 'accent.category.tool',
			label: 'Tool',
			note: '分類は chevron の形と語で示す。色は補助。',
			family: 'tool',
		},
	];
	return (
		<section
			aria-label="Category accents"
			className={css({
				display: 'flex',
				flexDirection: 'column',
				gap: '3',
				paddingBlock: '4',
			})}
		>
			<header
				className={css({
					display: 'flex',
					flexDirection: 'column',
					gap: '1',
				})}
			>
				<span
					className={css({
						fontFamily: 'mono',
						fontSize: 'xs',
						letterSpacing: '0.06em',
						textTransform: 'uppercase',
						color: 'text.muted',
					})}
				>
					Category
				</span>
				<p
					className={css({
						margin: '0',
						fontFamily: 'sans',
						fontSize: 'sm',
						color: 'text.muted',
					})}
				>
					Content category の 4 系統。形（StateMark）と語で分類し、色は補助の印として添えます。
					同じ形の色だけを変える表現は使いません。
				</p>
			</header>
			<ul
				className={css({
					margin: '0',
					padding: '0',
					listStyle: 'none',
					display: 'grid',
					gridTemplateColumns: { base: '1fr', md: 'repeat(2, minmax(0, 1fr))' },
					gap: '4',
				})}
			>
				{entries.map((entry) => (
					<li key={entry.token}>
						<CategoryCard entry={entry} />
					</li>
				))}
			</ul>
		</section>
	);
}

function CategoryCard({ entry }: { entry: CategoryEntry }) {
	return (
		<article
			className={css({
				display: 'flex',
				flexDirection: 'column',
				gap: '2',
				paddingBlock: '2',
			})}
			data-category-token={entry.token}
		>
			<div>
				<header
					className={css({
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'space-between',
						gap: '3',
						paddingBlock: '1',
					})}
				>
					<h3
						className={css({
							margin: '0',
							display: 'flex',
							alignItems: 'center',
							gap: '2',
							fontFamily: 'heading',
							fontSize: 'lg',
							fontWeight: '700',
							color: 'text.default',
							letterSpacing: '-0.01em',
						})}
					>
						<span className={CATEGORY_MARK[entry.family]}>
							<StateMark kind={entry.family} size="sm" />
						</span>
						{entry.label}
					</h3>
					<code
						className={css({
							fontFamily: 'mono',
							fontSize: 'xs',
							color: 'text.muted',
						})}
					>
						{entry.token}
					</code>
				</header>
				<p
					className={css({
						margin: '0',
						paddingBlock: '2',
						fontFamily: 'sans',
						fontSize: 'sm',
						lineHeight: '1.6',
						color: 'text.muted',
					})}
				>
					{entry.note}
				</p>
			</div>
		</article>
	);
}
