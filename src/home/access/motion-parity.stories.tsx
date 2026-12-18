import type { Meta, StoryObj } from '@storybook/react';
import type { ReactNode } from 'react';
import { DIGIT_EFFECTS } from './digit-effects';
import type { HomeCounterData } from './load.ts';
import { CounterTile } from './tiles.tsx';

/**
 * Motion-parity fixture (Issue #1534).
 *
 * This story is the reproducible surface the Issue asks for: every
 * state the counter renders — normal / empty / failure / compact —
 * in one document, captured TWICE by
 * `scripts/capture-a11y-reduced/motion.mjs`, once in a Playwright
 * `no-preference` context and once in a `reduce` context.
 *
 * The policy this fixture verifies is the INVERSE of the Issue #403
 * contract it replaces: `prefers-reduced-motion: reduce` must change
 * NOTHING. Every digit construction plays in both contexts, the
 * accessible name and the rendered text are identical, and the only
 * difference between the two panels is which OS preference the
 * browser was launched with. The fixture therefore reads no media
 * query and renders no mode banner — there is no motion branch left
 * to display. The capture proves the emulation reached the page by
 * evaluating `matchMedia('(prefers-reduced-motion: reduce)')` itself.
 *
 * What the fixture proves, and what it cannot:
 *
 *   - It proves the rendered animation is the same in both preference
 *     contexts, for EVERY state — the capture script reads all of
 *     them (`data-case` identifies each one) and compares the
 *     browser-reported `animation-name`, the accessible label, the
 *     slot count and the rendered text between the two contexts.
 *   - It cannot prove a human's reading experience. That half stays
 *     human evaluation.
 */

const NOW = Date.UTC(2026, 0, 5, 9, 0, 0);
const clock = () => NOW;

/**
 * The fixture states, identified for the capture script
 * (`scripts/capture-a11y-reduced/motion.mjs` asserts this exact set in
 * both preference contexts, so a state that stopped rendering fails
 * instead of shrinking the coverage silently).
 */
const CASE_IDS = {
	normal: '01-normal',
	empty: '02-empty',
	failure: '03-failure',
	compact: '04-compact',
} as const;

/** 1,234 hits, delta and period labels present. */
const NORMAL: HomeCounterData = {
	key: 'home-page',
	count: 1234,
	first_hit: Date.UTC(2026, 0, 1, 0, 0, 0),
	last_hit: NOW - 5 * 60_000,
	enabled: true,
};

/** Deployed but never visited: count 0, no first hit, no last hit. */
const EMPTY: HomeCounterData = {
	key: 'home-page',
	count: 0,
	first_hit: null,
	last_hit: null,
	enabled: true,
};

/** Counter unavailable — no consumer API key configured. */
const UNAVAILABLE: HomeCounterData = {
	key: 'home-page',
	count: 0,
	first_hit: null,
	last_hit: null,
	enabled: false,
};

const meta = {
	title: 'home/MotionParity',
	parameters: { layout: 'padded' },
	tags: ['autodocs'],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

interface CaseProps {
	caseId: string;
	label: string;
	caption: string;
	children: ReactNode;
}

function Case({ caseId, label, caption, children }: CaseProps) {
	return (
		<section
			// The state identity the capture script reads, so each row is
			// compared in its own right instead of "whatever strip came
			// first in the document".
			data-case={caseId}
			style={{
				display: 'flex',
				flexDirection: 'column',
				gap: 8,
				padding: 16,
				border: '1px solid #d7d9e0',
				borderRadius: 8,
			}}
		>
			<header style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
				<span style={{ font: '600 12px/1.4 ui-monospace, monospace', letterSpacing: '0.06em' }}>
					{label}
				</span>
				<span style={{ font: '400 12px/1.4 ui-monospace, monospace', color: '#5b6072' }}>
					{caption}
				</span>
			</header>
			{children}
		</section>
	);
}

function FixtureBody() {
	const narrow = { width: 320 };
	return (
		<div
			data-testid="motion-parity-fixture"
			style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 880 }}
		>
			<Case
				caseId={CASE_IDS.normal}
				label="01 normal"
				caption="1,234 page views · delta · period · last hit"
			>
				<CounterTile
					data={NORMAL}
					locale="en"
					now={clock}
					digitEffect={DIGIT_EFFECTS.construction}
				/>
			</Case>
			<Case caseId={CASE_IDS.empty} label="02 empty" caption="count 0 · no first hit · no last hit">
				<CounterTile
					data={EMPTY}
					locale="en"
					now={clock}
					digitEffect={DIGIT_EFFECTS.construction}
				/>
			</Case>
			<Case
				caseId={CASE_IDS.failure}
				label="03 failure"
				caption="consumer API key not configured — em-dash, no digit strip"
			>
				<CounterTile
					data={UNAVAILABLE}
					locale="en"
					now={clock}
					digitEffect={DIGIT_EFFECTS.construction}
				/>
			</Case>
			<Case
				caseId={CASE_IDS.compact}
				label="04 compact"
				caption="320 px column — the shipped mobile column width"
			>
				<div style={narrow}>
					<CounterTile
						data={NORMAL}
						locale="en"
						now={clock}
						digitEffect={DIGIT_EFFECTS.construction}
					/>
				</div>
			</Case>
		</div>
	);
}

export const Fixture: Story = {
	render: () => <FixtureBody />,
};
