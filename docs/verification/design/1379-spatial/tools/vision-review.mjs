// Vision review for 1379 artifacts. usage: node vision-review.mjs <model> <prompt> <outdir> <img...>
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, join } from 'node:path';
const [model, promptPath, outdir, ...images] = process.argv.slice(2);
const auth = JSON.parse(readFileSync(join(homedir(), '.local/share/opencode/auth.json'), 'utf8'));
const key = auth.openrouter.key;
const prompt = readFileSync(promptPath, 'utf8').replaceAll('{K}', String(images.length));
const content = [{ type: 'text', text: prompt }];
for (const img of images) {
	content.push({
		type: 'text',
		text: `=== IMAGE ${content.filter((c) => c.type === 'text').length} : ${basename(img)} ===`,
	});
	content.push({
		type: 'image_url',
		image_url: { url: `data:image/png;base64,${readFileSync(img).toString('base64')}` },
	});
}
const body = {
	model,
	messages: [{ role: 'user', content }],
	max_tokens: 3500,
	reasoning: { effort: 'low' },
};
let res;
let text;
for (let attempt = 0; attempt < 4; attempt++) {
	try {
		res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
			method: 'POST',
			headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
			body: JSON.stringify(body),
		});
		text = await res.text();
		if (res.ok) break;
	} catch (e) {
		text = String(e);
	}
	console.error('retry', attempt, text.slice(0, 120));
	await new Promise((r) => setTimeout(r, 15000 * (attempt + 1)));
}
if (!res || !res.ok) {
	console.error(`HTTP ${res?.status}: ${(text || '').slice(0, 400)}`);
	process.exit(1);
}
const json = JSON.parse(text);
mkdirSync(outdir, { recursive: true });
const msg = json.choices?.[0]?.message ?? {};
const outName = `${images.map((p) => basename(p)).join('+')}.md`;
writeFileSync(
	join(outdir, outName),
	`${msg.content ?? ''}\n\n---USAGE---\n${JSON.stringify(json.usage ?? {})}`,
);
console.log(
	'OK',
	outName,
	'content_len=',
	(msg.content || '').length,
	'reasoning_len=',
	(msg.reasoning || '').length,
);
