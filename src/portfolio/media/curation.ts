/**
 * Only observed, misattributed (slug, object) pairs are excluded. A different
 * project may own the exact same object. The affected CMS and D1 rows have
 * different keys even though both festival frames decode to identical pixels.
 */
function belongsTo(slug: string, key: string): boolean {
	if (slug === 'nulloto') {
		return (
			key !==
				'portfolio/nulloto/NullOto/media_1763992021441_gqoz0974e-vlcsnap-2025-11-24-19h38m34s975.png' &&
			key !==
				'portfolio/kosen-fes2025-ending/kosen-fes2025-ending/media_1763992067922_j122vo5a7-vlcsnap-2025-11-24-19h38m34s975.png'
		);
	}
	return (
		slug !== 'kakumei' ||
		key !==
			'portfolio/kakumei/kakumei/media_1786780004253_09119921df504256a0ba073f564bde68-test-upload.png'
	);
}

const fade = 'portfolio/homura/homura/media_1763979365296_rd5fl2mhf-videoframe_22232.png';
const frame = 'portfolio/homura/homura/media_1763979419960_eivupgusy-videoframe_105087.png';

// These observed GIFs start on solid colour or loop continuously. Only
// switch the exact pairs where the still is also a published CMS cover.
const animations = new Map<string, readonly [string, string]>([
	['icon-tegaki-anime', ['a4460f179e314d3fae4fd0ffc319fd9e', 'ef5bf2448f3c495f84a2425e9110175e']],
	['tegaki-anime', ['7nj5zjnyn', 'cchdggu62']],
]);

function uploadId(item?: ImageRecord) {
	return item?.r2Key.match(/\/media_\d{13}_([a-z0-9]+)-[^/]+$/)?.[1];
}

interface ImageRecord {
	contentType: string;
	r2Key: string;
	isCover: boolean;
	width: number | null;
	height: number | null;
	alt: string;
	caption: string | null;
}

function originalLabel(key: string, value: string) {
	const name =
		key
			.split('/')
			.at(-1)
			?.replace(/^media_\d+_[a-z0-9]+-/, '') ?? '';
	if (!name) return false;
	if (name === value || name.replace(/\.[^.]+$/, '') === value) return true;
	// Labels whose Japanese prefixes or punctuation the import stripped.
	return (
		(name === '80.jpg' && value === 'パンフレット-80') ||
		(name === 'Web-1920-2.png' && value === 'Web 1920 – 2') ||
		(value.startsWith('スクリーンショット ') &&
			name ===
				`${value
					.slice('スクリーンショット '.length)
					.replace(/\.png$/, '')
					.replace(' ', '-')}.png`)
	);
}

// A fallback caption describes a specific image. Never move it to a
// replacement upload, or erase an editor's newer, descriptive wording.
function describeCover<T extends ImageRecord>(slug: string, selected: T, cms: readonly T[]): T {
	let source = cms.find((item) => item.r2Key === selected.r2Key);
	// These two published copies of the same poster have identical pixels.
	if (!source && slug === 'multislicer' && uploadId(selected) === 'rw8hkaw04') {
		const filename = selected.r2Key.split('rw8hkaw04-').at(-1);
		source = cms.find((m) => m.r2Key === `portfolio/multislicer/${filename}`);
	}
	if (
		!source ||
		!source.alt.trim() ||
		source === selected ||
		originalLabel(source.r2Key, source.alt)
	)
		return selected;
	// The previous import copied a *different* frame's file name.
	const inherited = (text: string) =>
		originalLabel(selected.r2Key, text) ||
		(slug === 'seishun' &&
			uploadId(selected) === '48aa5e03b9984b0fb1250fcd6afb475d' &&
			text === 'videoframe_18304.png');
	const alt = !selected.alt.trim() || inherited(selected.alt) ? source.alt : selected.alt;
	const caption =
		selected.caption && inherited(selected.caption) ? source.caption : selected.caption;
	const size = selected.width && selected.height ? selected : source;
	return { ...selected, alt, caption, width: size.width, height: size.height };
}

/** A valid new D1 selection always wins. Never invent a missing cover. */
export function curatedMedia<T extends ImageRecord>(
	slug: string,
	storage: readonly T[],
	cms: readonly T[],
): readonly T[] {
	const available = (m: T) => belongsTo(slug, m.r2Key);
	const preferred = storage.find((m) => m.isCover && available(m));
	const reviewed = cms.find((m) => m.isCover && available(m));
	const pair = animations.get(slug);
	const replace =
		(slug === 'homura' && preferred?.r2Key === fade && reviewed?.r2Key === frame) ||
		(pair &&
			preferred?.contentType === 'image/gif' &&
			reviewed?.contentType === 'image/png' &&
			uploadId(preferred) === pair[0] &&
			uploadId(reviewed) === pair[1] &&
			cms.some((m) => m.r2Key === preferred.r2Key));
	const cover = replace ? reviewed : (preferred ?? reviewed);
	const media: T[] = [];
	const included = new Set<string>();
	if (cover) {
		media.push(describeCover(slug, cover, cms));
		included.add(cover.r2Key);
	}
	for (const m of [...storage, ...cms]) {
		if (!available(m) || included.has(m.r2Key)) continue;
		included.add(m.r2Key);
		const item = m.contentType === 'image/gif' ? describeCover(slug, m, cms) : m;
		media.push(item.isCover ? { ...item, isCover: false } : item);
	}
	return media;
}
