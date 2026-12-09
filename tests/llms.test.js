import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, mkdtemp, rm, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { build } from '../scripts/gerar-llms.mjs';

const SITE = new URL('../site/', import.meta.url);
let server, base, dir;

before(async () => {
	dir = await mkdtemp(path.join(tmpdir(), 'revisao-llms-'));
	process.env.DATA_DIR = dir;
	await mkdir(path.join(dir, 'progress'), { recursive: true });
	const { createServer } = await import('../server/server.js');
	server = createServer();
	await new Promise((r) => server.listen(0, r));
	base = `http://127.0.0.1:${server.address().port}`;
});
after(async () => {
	server.close();
	await rm(dir, { recursive: true, force: true });
});

test('llms.txt, llms-full.txt, md/ e sitemap estão atualizados (rode: node scripts/gerar-llms.mjs)', async () => {
	const out = await build();
	for (const [f, content] of Object.entries(out)) {
		assert.equal(await readFile(new URL(f, SITE), 'utf8'), content, `${f} desatualizado`);
	}
});

test('a versão para IAs inclui todas as páginas e os cartões', async () => {
	const llms = await readFile(new URL('llms.txt', SITE), 'utf8');
	for (const p of ['simulado', 'revisao-completa', 'prova1', 'prova2-2026', 'cartoes']) assert.match(llms, new RegExp(`/md/${p}\\.md`));
	const full = await readFile(new URL('llms-full.txt', SITE), 'utf8');
	assert.match(full, /# Cartões de revisão/);
	assert.doesNotMatch(full, /<(p|div|details|span)[ >]/); // sem HTML sobrando
});

test('robots.txt libera o site e o servidor entrega os arquivos para IAs com o tipo certo', async () => {
	const robots = await (await fetch(`${base}/robots.txt`)).text();
	assert.match(robots, /User-agent: \*\nAllow: \//);
	assert.match(robots, /Sitemap: /);
	for (const [f, type] of [['llms.txt', 'text/plain'], ['llms-full.txt', 'text/plain'], ['md/simulado.md', 'text/markdown'], ['sitemap.xml', 'application/xml']]) {
		const r = await fetch(`${base}/${f}`);
		assert.equal(r.status, 200, f);
		assert.ok(r.headers.get('content-type').startsWith(type), f);
	}
});
