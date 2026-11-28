import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, readdir, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { mergeProgress } from '../site/js/progress.js';

let server, base, dir;
const st = (last, extra = {}) => ({ state: 'review', step: 0, ivl: 3, ease: 2.5, due: last + 1, reps: 2, lapses: 0, last, ...extra });

before(async () => {
	dir = await mkdtemp(path.join(tmpdir(), 'revisao-'));
	process.env.DATA_DIR = dir;
	const { createServer } = await import('../server/server.js');
	const fs = await import('node:fs/promises');
	await fs.mkdir(path.join(dir, 'progress'), { recursive: true });
	server = createServer();
	await new Promise((r) => server.listen(0, r));
	base = `http://127.0.0.1:${server.address().port}`;
});
after(async () => {
	server.close();
	await rm(dir, { recursive: true, force: true });
});

test('mescla fica com a resposta mais recente de cada cartão', () => {
	const m = mergeProgress({ a: st(10), b: st(50) }, { a: st(20), c: st(5), 'X!': st(99) });
	assert.equal(m.a.last, 20);
	assert.equal(m.b.last, 50);
	assert.equal(m.c.last, 5);
	assert.equal(m['X!'], undefined);
});

test('PUT e GET de progresso por e-mail (sem guardar o e-mail)', async () => {
	const email = 'Pessoa@Exemplo.com ';
	let r = await fetch(base + '/api/progress', { method: 'PUT', body: JSON.stringify({ email, cards: { 'sh-acne': st(100) } }) });
	assert.equal(r.status, 200);
	r = await fetch(base + '/api/progress', { method: 'PUT', body: JSON.stringify({ email: 'pessoa@exemplo.com', cards: { 'sh-acne': st(50), 'md-bsp': st(70) } }) });
	const body = await r.json();
	assert.equal(body.cards['sh-acne'].last, 100);
	assert.equal(body.cards['md-bsp'].last, 70);
	r = await fetch(base + '/api/progress?email=' + encodeURIComponent('PESSOA@exemplo.com'));
	assert.deepEqual(Object.keys((await r.json()).cards).sort(), ['md-bsp', 'sh-acne']);
	const files = await readdir(path.join(dir, 'progress'));
	assert.equal(files.length, 1);
	assert.match(files[0], /^[0-9a-f]{64}\.json$/);
	assert.ok(!(await readFile(path.join(dir, 'progress', files[0]), 'utf8')).includes('exemplo'));
});

test('rejeita e-mail e progresso inválidos', async () => {
	let r = await fetch(base + '/api/progress?email=semarroba');
	assert.equal(r.status, 400);
	r = await fetch(base + '/api/progress', { method: 'PUT', body: JSON.stringify({ email: 'a@b.co', cards: { x: { state: 'hack' } } }) });
	assert.equal(r.status, 400);
	r = await fetch(base + '/api/progress', { method: 'PUT', body: 'x'.repeat(600 * 1024) });
	assert.equal(r.status, 413);
});

test('serve arquivos estáticos e bloqueia travessia de diretório', async () => {
	let r = await fetch(base + '/');
	assert.equal(r.status, 200);
	assert.match(r.headers.get('content-type'), /text\/html/);
	r = await fetch(base + '/js/srs.js');
	assert.match(r.headers.get('content-type'), /javascript/);
	r = await fetch(base + '/%2e%2e/server/server.js');
	assert.ok([403, 404].includes(r.status));
	r = await fetch(base + '/nao-existe.html');
	assert.equal(r.status, 404);
});
