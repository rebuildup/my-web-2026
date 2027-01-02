import type { ReactNode } from 'react';
import { css } from '../../../../styled-system/css';
import { Container } from '../layout/Container.tsx';

export interface PageClosingProps {
	readonly reactions: ReactNode;
	/** A parent reading column already supplies the gutter and section spacing. */
	readonly measuredByParent?: boolean;
}

/**
 * Keep the reaction controls on Home's
 * reading measure, including after a wide gallery. The route owns the
 * content of the slot. A second Container would subtract the gutter
 * again on narrow screens (Issue #1657).
 */
export function PageClosing({ reactions, measuredByParent = false }: PageClosingProps) {
	return (
		<div
			data-page-closing=""
			data-page-closing-measure={measuredByParent ? 'parent' : 'self'}
			className={measuredByParent ? undefined : css({ paddingBlock: { base: '6', md: '8' } })}
		>
			{measuredByParent ? reactions : <Container>{reactions}</Container>}
		</div>
	);
}
