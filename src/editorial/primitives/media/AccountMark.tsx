import { css } from '../../../../styled-system/css';
import { BrandGlyph, X_PATH } from './BrandGlyph.tsx';
import { MaterialSymbol } from './Symbol.tsx';
import { CODE_BRACKETS_PATH } from './materialSymbolPaths.ts';

export function AccountMark({ purpose }: { purpose: 'development' | 'video' }) {
	return (
		<span
			aria-hidden="true"
			data-account-purpose={purpose}
			className={css({ display: 'inline-flex', alignItems: 'center', gap: '0.5' })}
		>
			<BrandGlyph d={X_PATH} size={16} />
			{purpose === 'development' ? (
				<MaterialSymbol d={CODE_BRACKETS_PATH} size={12} />
			) : (
				<svg width="12" height="12" viewBox="0 0 24 24" focusable="false" aria-hidden="true">
					<path d="M8 5v14l11-7z" fill="none" stroke="currentColor" strokeWidth="2" />
				</svg>
			)}
		</span>
	);
}
