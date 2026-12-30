import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { rememberWork, resumeWork } from './return.ts';

afterEach(() => {
	cleanup();
	vi.restoreAllMocks();
});

function Gallery({ work = 'selected', entry = 'visit', view = 'development' }) {
	return (
		<main>
			<h1 id="portfolio-heading" tabIndex={-1}>
				Portfolio
			</h1>
			<div data-portfolio-view={view} onClickCapture={(event) => rememberWork(event, entry)}>
				<a href={`/portfolio/${work}`} onClick={(event) => event.preventDefault()}>
					Cover
				</a>
				<h2>
					<a href={`/portfolio/${work}`} onClick={(event) => event.preventDefault()}>
						{work}
					</a>
				</h2>
			</div>
		</main>
	);
}

describe('resuming the same published work after an explicit retry', () => {
	it.each(['selected', 'Cover'])(
		'returns to the original %s link after replacing the list',
		(name) => {
			const initial = render(<Gallery />);
			const selected = screen.getByText(name);
			fireEvent.click(selected);
			initial.unmount();
			render(<Gallery />);
			const current = screen.getByText(name);
			expect(current).not.toBe(selected);
			vi.spyOn(document, 'elementFromPoint').mockReturnValue(current);
			resumeWork('visit');
			expect(document.activeElement).toBe(current);
		},
	);

	it.each([
		['removed', 'new-public-work', 'visit', 'development'],
		['other visit', 'selected', 'another', 'development'],
		['other view', 'selected', 'visit', 'design'],
	])('never focuses an unrelated work (%s)', (_, work, entry, view) => {
		const initial = render(<Gallery />);
		fireEvent.click(screen.getByText('selected'));
		initial.unmount();
		render(<Gallery work={work} entry={entry} view={view} />);
		resumeWork(entry);
		expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1 }));
	});
});
