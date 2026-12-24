import { readFile } from 'node:fs/promises';
import { extname, relative, resolve } from 'node:path';
import { walkFiles } from '../lib/files/tree.mjs';

const clientOutput = resolve(process.argv[2] ?? 'dist/client');
const forbiddenSpecifier = 'cloudflare:workers';
const inspectedExtensions = new Set(['.html', '.js', '.mjs']);

const files = walkFiles(clientOutput).filter((file) => inspectedExtensions.has(extname(file)));
if (files.length === 0) {
	throw new Error(`Client output contains no inspectable assets: ${clientOutput}`);
}

const offenders = [];

for (const file of files) {
	const content = await readFile(file, 'utf8');
	if (content.includes(forbiddenSpecifier)) {
		offenders.push(relative(clientOutput, file));
	}
}

if (offenders.length > 0) {
	throw new Error(
		`Client output contains the Workers-only ${forbiddenSpecifier} specifier:\n${offenders.join('\n')}`,
	);
}

console.log(`Client output contains no ${forbiddenSpecifier} specifier.`);
