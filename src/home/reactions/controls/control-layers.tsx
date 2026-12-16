import { css } from '../../../../styled-system/css';

/**
 * The two overlay layers every reaction-row control renders for
 * `useControlHoverMotion` — the pointer-tracking fill sweep and the
 * hairline frame. Shared by the chips, the add button and the share
 * icons so the whole card speaks one control language: no layout
 * border anywhere, which is what lets the sweep reach the edge.
 */

/** The sweep layer: a `bg.subtle` disc that grows from the pointer entry point. */
export function ControlFillLayer() {
	return (
		<span
			data-btn-fill
			aria-hidden="true"
			className={css({
				position: 'absolute',
				borderRadius: '50%',
				backgroundColor: 'bg.subtle',
				opacity: '0',
				pointerEvents: 'none',
			})}
		/>
	);
}

/** The hairline frame overlay — `border.subtle`, inset to the control's edge. */
export function ControlFrameLayer() {
	return (
		<span
			data-btn-frame
			aria-hidden="true"
			className={css({
				position: 'absolute',
				inset: '0',
				borderRadius: 'inherit',
				borderWidth: '1px',
				borderStyle: 'solid',
				borderColor: 'border.subtle',
				pointerEvents: 'none',
			})}
		/>
	);
}
