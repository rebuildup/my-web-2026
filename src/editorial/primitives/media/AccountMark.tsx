import { css } from '../../../../styled-system/css';
import { BrandGlyph, X_PATH } from './BrandGlyph.tsx';
import { MaterialSymbol } from './Symbol.tsx';
import { CODE_BRACKETS_PATH } from './materialSymbolPaths.ts';

/**
 * The two X accounts are different destinations, so the shared mark
 * carries a purpose badge big enough to tell them apart at a glance —
 * a 12 px glyph floating beside the X read as decoration, not as a
 * distinction (supervisor review, PR #1821). The badge is a small
 * filled coin with a hairline, so the `</>` / `▶` inside stays legible
 * at touch size; the accessible name still comes from the link's own
 * label, never from this aria-hidden mark.
 */
export function AccountMark({ purpose }: { purpose: 'development' | 'video' }) {
	return (
		<span
			aria-hidden="true"
			data-account-purpose={purpose}
			className={css({ display: 'inline-flex', alignItems: 'center', gap: '1' })}
		>
			<BrandGlyph d={X_PATH} size={16} />
			<span
				className={css({
					display: 'inline-flex',
					alignItems: 'center',
					justifyContent: 'center',
					width: '16px',
					height: '16px',
					borderRadius: 'full',
					borderWidth: '1px',
					borderStyle: 'solid',
					borderColor: 'border.subtle',
					backgroundColor: 'bg.subtle',
					color: 'text.default',
				})}
			>
				{purpose === 'development' ? (
					<MaterialSymbol d={CODE_BRACKETS_PATH} size={11} />
				) : (
					<svg width="11" height="11" viewBox="0 0 24 24" focusable="false" aria-hidden="true">
						<path d="M8 5v14l11-7z" fill="currentColor" />
					</svg>
				)}
			</span>
		</span>
	);
}
