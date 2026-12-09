// Servidor do site de revisão: entrega os arquivos estáticos de site/ e guarda o
// progresso dos cartões de cada pessoa. Node puro, sem dependências.
//
// A pessoa é identificada só pelo e-mail, e nem ele fica gravado: o arquivo de cada
// uma tem como nome o SHA-256 do e-mail normalizado, e o conteúdo é apenas o estado
// dos cartões (intervalo, facilidade, data da próxima revisão...).
//
// Variáveis: PORT (padrão 8137; o Dockerfile usa 3000), DATA_DIR (padrão ./data), SITE_DIR (padrão ../site).

import http from 'node:http';
import { createHash } from 'node:crypto';
import { promises as fs, createReadStream } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
// o mesmo módulo roda no navegador (site/js/progress.js): uma única regra de mescla
import { mergeProgress, validCards } from '../site/js/progress.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 8137);
const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(here, '..', 'data'));
const SITE_DIR = path.resolve(process.env.SITE_DIR || path.join(here, '..', 'site'));
const PROGRESS_DIR = path.join(DATA_DIR, 'progress');
const MAX_BODY = 512 * 1024;

const TYPES = {
	'.html': 'text/html; charset=utf-8',
	'.css': 'text/css; charset=utf-8',
	'.js': 'text/javascript; charset=utf-8',
	'.json': 'application/json; charset=utf-8',
	'.webmanifest': 'application/manifest+json',
	'.svg': 'image/svg+xml',
	'.png': 'image/png',
	'.webp': 'image/webp',
	'.ico': 'image/x-icon',
	'.txt': 'text/plain; charset=utf-8',
	'.md': 'text/markdown; charset=utf-8',
	'.xml': 'application/xml; charset=utf-8',
};

const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;

export function normalizeEmail(e) {
	return typeof e === 'string' ? e.trim().toLowerCase() : '';
}

function fileFor(email) {
	const h = createHash('sha256').update(email).digest('hex');
	return path.join(PROGRESS_DIR, h + '.json');
}

async function readProgress(email) {
	try {
		const raw = await fs.readFile(fileFor(email), 'utf8');
		const data = JSON.parse(raw);
		return validCards(data.cards) ? data.cards : {};
	} catch {
		return {};
	}
}

// grava num arquivo temporário e renomeia: uma queda no meio nunca deixa o JSON pela metade
async function writeProgress(email, cards) {
	const f = fileFor(email);
	const tmp = f + '.' + process.pid + '.' + Date.now() + '.tmp';
	await fs.mkdir(PROGRESS_DIR, { recursive: true });
	await fs.writeFile(tmp, JSON.stringify({ cards, savedAt: Date.now() }));
	await fs.rename(tmp, f);
}

// uma fila por pessoa: dois PUT simultâneos (duas abas) não se sobrescrevem
const queues = new Map();
function serialize(key, fn) {
	const prev = queues.get(key) || Promise.resolve();
	const next = prev.then(fn, fn);
	const settled = next.catch(() => {});
	queues.set(key, settled);
	// limpa a fila quando termina; um erro aqui já é tratado por quem chamou (via `next`)
	settled.then(() => {
		if (queues.get(key) === settled) queues.delete(key);
	});
	return next;
}

function send(res, status, body, headers = {}) {
	const isJson = typeof body !== 'string';
	res.writeHead(status, {
		'Content-Type': isJson ? TYPES['.json'] : 'text/plain; charset=utf-8',
		'Cache-Control': 'no-store',
		...headers,
	});
	res.end(isJson ? JSON.stringify(body) : body);
}

function readBody(req) {
	return new Promise((resolve, reject) => {
		let size = 0;
		const chunks = [];
		req.on('data', (c) => {
			size += c.length;
			// grande demais: continua lendo e descartando (para responder 413 de forma limpa),
			// mas corta a conexão se passar muito do limite
			if (size > MAX_BODY * 16) req.destroy();
			else if (size <= MAX_BODY) chunks.push(c);
		});
		req.on('end', () => {
			if (size > MAX_BODY) reject(Object.assign(new Error('too large'), { status: 413 }));
			else resolve(Buffer.concat(chunks).toString('utf8'));
		});
		req.on('error', reject);
	});
}

async function api(req, res, url) {
	if (url.pathname === '/api/health') return send(res, 200, { ok: true });
	if (url.pathname !== '/api/progress') return send(res, 404, { error: 'not found' });

	if (req.method === 'GET') {
		const email = normalizeEmail(url.searchParams.get('email'));
		if (!EMAIL_RE.test(email)) return send(res, 400, { error: 'e-mail inválido' });
		return send(res, 200, { cards: await readProgress(email) });
	}

	if (req.method === 'PUT' || req.method === 'POST') {
		let payload;
		try {
			payload = JSON.parse(await readBody(req));
		} catch (e) {
			return send(res, e.status || 400, { error: 'corpo inválido' });
		}
		const email = normalizeEmail(payload && payload.email);
		if (!EMAIL_RE.test(email)) return send(res, 400, { error: 'e-mail inválido' });
		if (!validCards(payload.cards)) return send(res, 400, { error: 'progresso inválido' });
		const merged = await serialize(email, async () => {
			const current = await readProgress(email);
			const m = mergeProgress(current, payload.cards);
			await writeProgress(email, m);
			return m;
		});
		return send(res, 200, { cards: merged });
	}

	return send(res, 405, { error: 'method not allowed' }, { Allow: 'GET, PUT' });
}

async function serveStatic(req, res, url) {
	if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'method not allowed');
	let rel;
	try {
		rel = decodeURIComponent(url.pathname);
	} catch {
		return send(res, 400, 'bad request');
	}
	if (rel.endsWith('/')) rel += 'index.html';
	const file = path.join(SITE_DIR, path.normalize(rel));
	if (!file.startsWith(SITE_DIR + path.sep)) return send(res, 403, 'forbidden');

	let stat;
	try {
		stat = await fs.stat(file);
		if (stat.isDirectory()) {
			res.writeHead(301, { Location: url.pathname + '/' });
			return res.end();
		}
	} catch {
		return send(res, 404, 'Página não encontrada');
	}

	const ext = path.extname(file).toLowerCase();
	const etag = `"${stat.size.toString(16)}-${Math.floor(stat.mtimeMs).toString(16)}"`;
	// imagens não mudam entre deploys; o resto sempre revalida (uma versão nova aparece no próximo acesso)
	const cache = url.pathname.startsWith('/img/') ? 'public, max-age=604800' : 'no-cache';
	if (req.headers['if-none-match'] === etag) {
		res.writeHead(304, { ETag: etag, 'Cache-Control': cache });
		return res.end();
	}
	res.writeHead(200, {
		'Content-Type': TYPES[ext] || 'application/octet-stream',
		'Content-Length': stat.size,
		'Cache-Control': cache,
		ETag: etag,
		'X-Content-Type-Options': 'nosniff',
	});
	if (req.method === 'HEAD') return res.end();
	createReadStream(file).pipe(res);
}

export function createServer() {
	return http.createServer(async (req, res) => {
		const url = new URL(req.url, 'http://localhost');
		try {
			if (url.pathname.startsWith('/api/')) await api(req, res, url);
			else await serveStatic(req, res, url);
		} catch (e) {
			console.error(e);
			if (!res.headersSent) send(res, 500, { error: 'erro interno' });
		}
	});
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	await fs.mkdir(PROGRESS_DIR, { recursive: true });
	const server = createServer();
	server.listen(PORT, () => console.log(`revisao-cg em http://localhost:${PORT} (dados em ${DATA_DIR})`));
	const stop = () => server.close(() => process.exit(0));
	process.on('SIGTERM', stop);
	process.on('SIGINT', stop);
}
