/**
 * Home's small cover gallery reuses the same static WebP files as the
 * GitHub profile README. The filenames intentionally match that public
 * asset set; the route supplies titles and cover alt text from the
 * published portfolio rows.
 */
export const HOME_PROFILE_WORK_IMAGES = [
	{ slug: 'my-web-2025', width: 848, height: 588, fig: 'FIG.04' },
	{ slug: 'multislicer', width: 1200, height: 1200, fig: 'FIG.05' },
	{ slug: 'seishun', width: 1200, height: 675, fig: 'FIG.03' },
	{ slug: 'kosen-fes-2025', width: 1200, height: 919, fig: 'FIG.06' },
	{ slug: 'pomodoroom', width: 1200, height: 674, fig: 'FIG.07' },
] as const;

export interface HomeProfileWork {
	slug: string;
	fig: string;
	src: string;
	width: number;
	height: number;
	title: string;
	alt: string;
}

interface PublishedWorkRow {
	slug: string;
	title: string;
	media: readonly { alt: string; isCover: boolean }[];
}

/** Resolve the README image set against the published portfolio rows. */
export function resolveHomeProfileWorks(projects: readonly PublishedWorkRow[]): HomeProfileWork[] {
	const bySlug = new Map(projects.map((project) => [project.slug, project]));
	return HOME_PROFILE_WORK_IMAGES.flatMap((image) => {
		const project = bySlug.get(image.slug);
		const cover = project?.media.find((media) => media.isCover);
		if (!project || !cover) return [];
		return [
			{
				...image,
				src: `/github-profile/works/${image.slug}.webp`,
				title: project.title,
				alt: cover.alt || project.title,
			},
		];
	});
}
