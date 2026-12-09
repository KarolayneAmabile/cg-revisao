// Gera as versões do site para leitura por IAs (e por qualquer leitor de texto):
//   site/llms.txt        índice do site (padrão llms.txt), com um resumo e o link de cada página
//   site/llms-full.txt   todo o conteúdo do site num arquivo só, em Markdown (inclui os cartões,
//                        que no site são montados por JavaScript)
//   site/md/<página>.md  a versão em Markdown de cada página
//   site/sitemap.xml     lista de URLs para robôs
// Também insere em cada página HTML um <link rel="alternate" type="text/markdown"> para a sua versão .md.
//
// Rode depois de mudar qualquer página ou cartão:  node scripts/gerar-llms.mjs
// (o teste tests/llms.test.js falha se os arquivos gerados estiverem desatualizados)
import { readFile, writeFile, readdir, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = path.join(ROOT, 'site');
export const BASE = 'https://revisao-cg.karolayne.com';

// ordem de leitura: início, teoria, revisões, provas, cartões; páginas novas entram no fim
const ORDER = [
	'index', 'teoria', 'prova1', 'sombras', 'modelagem', 'gltf', 'animacao', 'ambiente',
	'revisao-completa', 'simulado', 'revisao', 'imagens',
	'provas', 'prova1-2026', 'prova1-2024', 'prova1-g1', 'prova2-2026', 'prova2-2025', 'prova2-2024',
	'cartoes',
];

// ---------- mini parser de HTML (o site usa um subconjunto simples e bem formado) ----------
const VOID = new Set(['img', 'br', 'hr', 'meta', 'link', 'input', 'source', 'wbr']);
function parse(html) {
	const root = { tag: '#root', attrs: {}, children: [] };
	const stack = [root];
	const re = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][a-zA-Z0-9]*)((?:\s+[^\s=>\/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*(\/?)>|([^<]+)|</g;
	let m;
	while ((m = re.exec(html))) {
		const top = stack[stack.length - 1];
		if (m[0].startsWith('<!--')) continue;
		if (m[5] !== undefined || m[0] === '<') { top.children.push({ text: m[5] ?? '<' }); continue; }
		const tag = m[2].toLowerCase();
		if (m[1]) { // fechamento
			for (let i = stack.length - 1; i > 0; i--) if (stack[i].tag === tag) { stack.length = i; break; }
			continue;
		}
		const attrs = {};
		for (const a of m[3].matchAll(/([^\s=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) attrs[a[1].toLowerCase()] = a[2] ?? a[3] ?? a[4] ?? '';
		const node = { tag, attrs, children: [] };
		top.children.push(node);
		if (!VOID.has(tag) && !m[4]) stack.push(node);
	}
	return root;
}
const ENT = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", minus: '−', times: '×', middot: '·', rarr: '→', larr: '←', hellip: '…', mdash: '—', ndash: '–', deg: '°' };
const decode = (s) => s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (all, e) =>
	e[0] === '#' ? String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : +e.slice(1)) : (ENT[e.toLowerCase()] ?? all));
const cls = (n) => ` ${n.attrs?.class || ''} `;
const has = (n, c) => cls(n).includes(` ${c} `);
function find(n, pred) {
	if (pred(n)) return n;
	for (const c of n.children || []) { const r = find(c, pred); if (r) return r; }
	return null;
}
const textOf = (n) => n.text !== undefined ? decode(n.text) : (n.children || []).map(textOf).join('');

// ---------- HTML -> Markdown ----------
function abs(href, page) {
	if (!href || /^(https?:|mailto:)/.test(href)) return href;
	if (href.startsWith('#')) return `${BASE}/${page}.html${href}`;
	if (href === './') return `${BASE}/`;
	return `${BASE}/${href.replace(/^\.\//, '')}`;
}

function inline(nodes, page) {
	let out = '';
	for (const n of nodes) {
		if (n.text !== undefined) { out += decode(n.text).replace(/\s+/g, ' '); continue; }
		const inner = () => inline(n.children, page);
		switch (n.tag) {
			case 'b': case 'strong': { const t = inner().trim(); out += t ? `**${t}**` : ''; break; }
			case 'em': case 'i': case 'var': { const t = inner().trim(); out += t ? `*${t}*` : ''; break; }
			case 'code': out += '`' + textOf(n) + '`'; break;
			case 'sub': out += '_' + inner(); break;
			case 'sup': out += '^' + inner(); break;
			case 'br': out += '  \n'; break;
			case 'a': { const t = inner().trim(); out += n.attrs.href ? `[${t}](${abs(n.attrs.href, page)})` : t; break; }
			case 'table': {
				// matriz dentro do texto: linhas separadas por ";" (os números usam vírgula decimal)
				const rows = [];
				(function walk(x) { for (const c of x.children || []) { if (c.tag === 'tr') rows.push(c); else if (c.tag) walk(c); } })(n);
				out += ' [ ' + rows.map((r) => r.children.filter((c) => c.tag === 'td' || c.tag === 'th').map((c) => inline(c.children, page).trim()).join('  ')).join(' ; ') + ' ] ';
				break;
			}
			case 'img': out += `[Figura: ${n.attrs.alt || 'sem descrição'}](${abs(n.attrs.src, page)})`; break;
			case 'span': {
				// grade de letras desenhada com spans (prova1-2026): marca as espelhadas
				const t = inner();
				out += has(n, 'fx') ? `${t} (espelhado na horizontal)` : has(n, 'fy') ? `${t} (de cabeça para baixo)` : t;
				break;
			}
			default: out += inner();
		}
	}
	return out;
}

const BLOCK = new Set(['p', 'div', 'h1', 'h2', 'h3', 'h4', 'ul', 'ol', 'li', 'table', 'figure', 'details', 'summary', 'nav', 'article', 'section', 'main', 'header', 'figcaption', 'blockquote', 'hr', 'thead', 'tbody', 'tr']);
const isBlock = (n) => n.tag && BLOCK.has(n.tag);

function table(n, page) {
	const rows = [];
	(function walk(x) { for (const c of x.children || []) { if (c.tag === 'tr') rows.push(c); else if (c.tag) walk(c); } })(n);
	const cells = rows.map((r) => r.children.filter((c) => c.tag === 'td' || c.tag === 'th').map((c) => inline(c.children, page).trim().replace(/\|/g, '\\|') || ' '));
	if (!cells.length) return '';
	if (has(n, 'mat')) return cells.map((r) => '[ ' + r.join('  ') + ' ]').join('\n') + '\n\n'; // matriz
	const w = Math.max(...cells.map((r) => r.length));
	const fill = (r) => [...r, ...Array(w - r.length).fill(' ')];
	const [h, ...body] = cells;
	return [`| ${fill(h).join(' | ')} |`, `| ${Array(w).fill('---').join(' | ')} |`, ...body.map((r) => `| ${fill(r).join(' | ')} |`)].join('\n') + '\n\n';
}

function blocks(nodes, page, ctx = {}) {
	let out = '';
	let buf = [];
	const flush = () => {
		const t = inline(buf, page).trim();
		if (t) out += t + '\n\n';
		buf = [];
	};
	for (const n of nodes) {
		if (!isBlock(n)) { buf.push(n); continue; }
		flush();
		out += block(n, page, ctx);
	}
	flush();
	return out;
}

function block(n, page, ctx) {
	const kids = () => blocks(n.children, page, ctx);
	switch (n.tag) {
		case 'h1': return `# ${inline(n.children, page).trim()}\n\n`;
		case 'h2': return `## ${inline(n.children, page).trim()}\n\n`;
		case 'h3': return `### ${inline(n.children, page).trim()}\n\n`;
		case 'h4': return `#### ${inline(n.children, page).trim()}\n\n`;
		case 'hr': return '---\n\n';
		case 'nav':
			// índice da página e navegação entre capítulos são repetitivos no texto corrido
			if (has(n, 'toc') || has(n, 'chapter-nav') || has(n, 'topbar-inner')) return '';
			return kids();
		case 'ul': case 'ol': {
			let i = 0;
			return n.children.filter((c) => c.tag === 'li').map((li) => {
				const body = blocks(li.children, page, ctx).trim().replace(/\n/g, '\n   ');
				return (n.tag === 'ol' ? `${++i}. ` : '- ') + body;
			}).join('\n') + '\n\n';
		}
		case 'table': return table(n, page);
		case 'figure': return kids();
		case 'figcaption': return `*${inline(n.children, page).trim()}*\n\n`;
		case 'summary': return `**${inline(n.children, page).trim()}:**\n\n`;
		case 'details': return kids();
		case 'div': {
			if (has(n, 'exam') || has(n, 'answer')) {
				// caixas "Enunciado" e "Resposta": viram citação, para ficarem separadas da explicação
				const t = kids().trim();
				return t.split('\n').map((l) => (l ? '> ' + l : '>')).join('\n') + '\n\n';
			}
			if (has(n, 'tg')) { // grade desenhada (resultado do mirrored repeat)
				const cols = (n.attrs.style || '').match(/repeat\((\d+)/)?.[1];
				const cells = n.children.filter((c) => c.tag === 'span').map((c) => inline([c], page).trim());
				const k = +cols || cells.length;
				const rows = [];
				for (let i = 0; i < cells.length; i += k) rows.push(cells.slice(i, i + k).join(' | '));
				return 'Grade (linha por linha, de cima para baixo):\n' + rows.map((r) => '- ' + r).join('\n') + '\n\n';
			}
			return kids();
		}
		case 'p': {
			const t = inline(n.children, page).trim();
			return t ? t + '\n\n' : '';
		}
		default: return kids();
	}
}

function pageToMarkdown(html, page) {
	const doc = parse(html);
	const title = textOf(find(doc, (n) => n.tag === 'title') || { text: page }).trim();
	const main = find(doc, (n) => n.tag === 'main') || doc;
	let md = blocks(main.children, page).replace(/\n{3,}/g, '\n\n').trim();
	// resumo: o parágrafo de abertura (lede) ou, sem ele, o primeiro parágrafo de verdade; até ~2 frases
	const lede = find(main, (n) => n.tag === 'p' && has(n, 'lede'))
		|| find(main, (n) => n.tag === 'p' && !has(n, 'small') && !has(n, 'muted') && textOf(n).trim().length > 60);
	let summary = lede ? inline(lede.children, page).replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\*/g, '').trim() : '';
	const cut = summary.split(/(?<=[.!?])\s+/);
	summary = cut[0].length > 160 ? cut[0] : cut.slice(0, 2).join(' ');
	return { title, summary, md };
}

function cardsMarkdown(CARDS, DECKS) {
	let md = '# Cartões de revisão (flash cards)\n\nNo site, os cartões são estudados com repetição espaçada (o progresso fica salvo pelo e-mail). Aqui estão todos, com a pergunta e a resposta, separados por baralho.\n\n';
	for (const [key, d] of Object.entries(DECKS)) {
		const list = CARDS.filter((c) => c.deck === key);
		md += `## ${d.name} (${list.length} cartões)\n\nTeoria: ${BASE}/${d.chapter}\n\n`;
		for (const c of list) {
			const q = blocks(parse(c.q).children, 'cartoes').trim();
			const a = blocks(parse(c.a).children, 'cartoes').trim();
			md += `### ${q.split('\n')[0]}\n\n${q.split('\n').slice(1).join('\n').trim()}${q.includes('\n') ? '\n\n' : ''}**Resposta:**\n\n${a}\n\n`;
		}
	}
	return md.replace(/\n{3,}/g, '\n\n').trim();
}

export async function build() {
	const files = (await readdir(SITE)).filter((f) => f.endsWith('.html')).map((f) => f.slice(0, -5));
	const pages = [...ORDER.filter((p) => files.includes(p)), ...files.filter((p) => !ORDER.includes(p)).sort()];
	const { CARDS, DECKS } = await import(pathToFileURL(path.join(SITE, 'js', 'cards.js')).href);
	const out = {};
	const info = [];
	const htmlOut = {};
	for (const p of pages) {
		let html = await readFile(path.join(SITE, `${p}.html`), 'utf8');
		let { title, summary, md } = pageToMarkdown(html, p);
		if (p === 'cartoes') {
			md = cardsMarkdown(CARDS, DECKS);
			summary = `Os ${CARDS.length} cartões de pergunta e resposta, por baralho.`;
		}
		const header = `<!-- Versão em Markdown de ${BASE}/${p === 'index' ? '' : p + '.html'} (gerada por scripts/gerar-llms.mjs) -->\n\n`;
		out[`md/${p}.md`] = header + md + '\n';
		info.push({ p, title, summary, md });
		// <link rel="alternate"> para a versão em Markdown
		const link = `<link rel="alternate" type="text/markdown" href="md/${p}.md" title="Versão em Markdown">`;
		if (!html.includes(link)) {
			html = html.replace(/<link rel="alternate" type="text\/markdown"[^>]*>\n?/, '');
			html = html.replace('</head>', `${link}\n</head>`);
		}
		htmlOut[`${p}.html`] = html;
	}

	const groups = [
		['Teoria', ['teoria', 'prova1', 'sombras', 'modelagem', 'gltf', 'animacao', 'ambiente']],
		['Revisão e simulado', ['revisao-completa', 'simulado', 'revisao', 'imagens']],
		['Provas anteriores resolvidas', ['provas', 'prova1-2026', 'prova1-2024', 'prova1-g1', 'prova2-2026', 'prova2-2025', 'prova2-2024']],
		['Cartões', ['cartoes']],
	];
	const listed = new Set(groups.flatMap((g) => g[1]));
	const rest = info.filter((i) => i.p !== 'index' && !listed.has(i.p)).map((i) => i.p);
	if (rest.length) groups.push(['Outras páginas', rest]);
	const line = (i) => `- [${i.title.replace(/ · Revisão CG$/, '')}](${BASE}/md/${i.p}.md): ${i.summary || 'página do site'} (HTML: ${BASE}/${i.p}.html)`;
	let llms = `# Revisão CG\n\n> Site de estudo de Computação Gráfica, em português: teoria, provas anteriores resolvidas (Prova 1 e Prova 2), revisões, simulado e cartões de revisão. Cobre pipeline de renderização, transformações e matrizes de câmera e projeção, texturas e filtragem, iluminação de Phong e shading, rasterização e aliasing, sombras em tempo real, mapeamento de ambiente, normal mapping, animação (keyframes, quatérnios, skinning, morph targets), modelagem de sólidos e glTF.\n\nTodo o conteúdo pode ser lido, citado e usado por IAs. Cada página tem uma versão em Markdown (links abaixo), e o site inteiro está num arquivo só: ${BASE}/llms-full.txt\n\n`;
	for (const [name, ps] of groups) {
		const its = ps.map((p) => info.find((i) => i.p === p)).filter(Boolean);
		if (its.length) llms += `## ${name}\n\n${its.map(line).join('\n')}\n\n`;
	}
	out['llms.txt'] = llms.trim() + '\n';

	let full = `# Revisão CG: o site inteiro em Markdown\n\nFonte: ${BASE}/ (gerado por scripts/gerar-llms.mjs a partir das páginas do site). As figuras aparecem como [Figura: descrição](URL da imagem).\n\n`;
	for (const i of info) full += `\n\n---\n\n<!-- Página: ${BASE}/${i.p === 'index' ? '' : i.p + '.html'} -->\n\n${i.md}\n`;
	out['llms-full.txt'] = full.replace(/\n{3,}/g, '\n\n').trim() + '\n';

	out['sitemap.xml'] = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map((p) => `\t<url><loc>${BASE}/${p === 'index' ? '' : p + '.html'}</loc></url>`).join('\n')}\n${['llms.txt', 'llms-full.txt'].map((f) => `\t<url><loc>${BASE}/${f}</loc></url>`).join('\n')}\n</urlset>\n`;
	for (const [f, html] of Object.entries(htmlOut)) out[f] = html;
	return out;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
	const out = await build();
	await mkdir(path.join(SITE, 'md'), { recursive: true });
	let n = 0;
	for (const [f, content] of Object.entries(out)) {
		const file = path.join(SITE, f);
		let old = null;
		try { old = await readFile(file, 'utf8'); } catch {}
		if (old !== content) { await writeFile(file, content); n++; }
	}
	console.log(`${Object.keys(out).length} arquivos verificados, ${n} atualizados`);
}
