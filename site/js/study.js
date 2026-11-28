import { CARDS, DECKS } from './cards.js';
import { getEmail, Progress, onSyncStatus } from './store.js';
import { renderLogin, esc } from './ui.js';
import { answer, preview, formatDelay, buildQueue, pickNext, AGAIN, HARD, GOOD, EASY, MIN } from './srs.js';

const $ = (id) => document.getElementById(id);
const LABELS = { [AGAIN]: 'Errei', [HARD]: 'Difícil', [GOOD]: 'Bom', [EASY]: 'Fácil' };

function pref(key, fallback) {
	try {
		return localStorage.getItem(key) ?? fallback;
	} catch {
		return fallback;
	}
}
function setPref(key, v) {
	try {
		localStorage.setItem(key, v);
	} catch {
		/* sem armazenamento: a escolha vale só nesta visita */
	}
}

let prog = null;
let deck = new URLSearchParams(location.search).get('baralho') || pref('cg-deck', 'todos');
if (deck !== 'todos' && !DECKS[deck]) deck = 'todos';
let newPerDay = Number(pref('cg-new-per-day', '20')) || 20;
let extraNew = 0;
let current = null;
let lastId = null;
let revealed = false;
let shownAt = 0;
let wakeTimer = null;

function deckCards() {
	return deck === 'todos' ? CARDS : CARDS.filter((c) => c.deck === deck);
}

function renderFilters() {
	const opts = [['todos', 'Todos'], ...Object.entries(DECKS).map(([k, d]) => [k, d.name])];
	$('filters').innerHTML = opts
		.map(([k, n]) => `<button type="button" class="chip" data-deck="${k}" aria-pressed="${k === deck}">${esc(n)}</button>`)
		.join('');
}

$('filters').addEventListener('click', (e) => {
	const b = e.target.closest('[data-deck]');
	if (!b) return;
	deck = b.dataset.deck;
	setPref('cg-deck', deck);
	extraNew = 0;
	history.replaceState(null, '', deck === 'todos' ? 'cartoes.html' : `cartoes.html?baralho=${deck}`);
	renderFilters();
	next();
});

function setCounts(q) {
	$('n-new').textContent = q.fresh.length;
	$('n-learn').textContent = q.learning.length + q.ahead.length;
	$('n-review').textContent = q.review.length;
}

function next() {
	clearTimeout(wakeTimer);
	const now = Date.now();
	const q = buildQueue(deckCards(), prog.cards, now, { newPerDay, extraNew });
	setCounts(q);
	current = pickNext(q, lastId);
	if (!current) return showDone(q, now);
	$('done').hidden = true;
	$('card-area').hidden = false;
	revealed = false;
	const d = DECKS[current.deck];
	const p = prog.cards[current.id];
	const kind = !p ? 'novo' : p.state === 'review' ? 'revisão' : 'aprendendo';
	$('tag').innerHTML = `${esc(d.name)} · ${kind} · <a href="${d.chapter}" target="_blank" rel="noopener">ler no capítulo</a>`;
	$('front').innerHTML = current.q;
	$('back').innerHTML = current.a;
	$('back-wrap').hidden = true;
	$('hint').hidden = false;
	$('answers').className = 'answers show-only';
	$('answers').innerHTML = '<button class="show" id="show" type="button">Mostrar resposta</button>';
	window.scrollTo({ top: 0 });
}

function reveal() {
	if (!current || revealed) return;
	revealed = true;
	shownAt = Date.now();
	$('back-wrap').hidden = false;
	$('hint').hidden = true;
	const pv = preview(prog.cards[current.id], Date.now());
	$('answers').className = 'answers';
	$('answers').innerHTML = [AGAIN, HARD, GOOD, EASY]
		.map((g) => `<button type="button" class="a${g}" data-grade="${g}">${LABELS[g]}<small>${formatDelay(pv[g])}</small></button>`)
		.join('');
}

function grade(g) {
	if (!current || !revealed) return;
	// evita resposta por toque duplo acidental logo depois de revelar
	if (Date.now() - shownAt < 300) return;
	const now = Date.now();
	prog.set(current.id, answer(prog.cards[current.id], g, now));
	lastId = current.id;
	next();
}

function showDone(q, now) {
	$('card-area').hidden = true;
	const done = $('done');
	done.hidden = false;
	let msg = '';
	if (q.nextLearnAt) {
		const mins = Math.max(1, Math.ceil((q.nextLearnAt - now) / MIN));
		msg = `<p class="muted">Há cartões em aprendizado: o próximo volta em ${mins} min. Esta página atualiza sozinha.</p>`;
		wakeTimer = setTimeout(next, Math.min(q.nextLearnAt - now + 500, 2 ** 31 - 1));
	}
	const remaining = q.freshTotal - q.fresh.length;
	const more = remaining > 0
		? `<button class="btn secondary" type="button" id="more">Estudar mais ${Math.min(10, remaining)} novos</button>`
		: '';
	done.innerHTML = `
		<h2>Tudo em dia${deck === 'todos' ? '' : ` em ${esc(DECKS[deck].name)}`}</h2>
		<p>Você revisou tudo o que estava agendado para agora.</p>
		${msg}
		${remaining > 0 ? `<p class="muted">Ainda há ${remaining} cartões que você não viu neste assunto.</p>` : ''}
		<div class="row" style="justify-content:center">${more}<a class="btn link" href="./">Voltar ao início</a></div>`;
	const btn = $('more');
	if (btn) btn.addEventListener('click', () => {
		extraNew += 10;
		next();
	});
}

$('card').addEventListener('click', (e) => {
	if (e.target.closest('a')) return;
	reveal();
});
$('answers').addEventListener('click', (e) => {
	if (e.target.closest('#show')) return reveal();
	const b = e.target.closest('[data-grade]');
	if (b) grade(Number(b.dataset.grade));
});
document.addEventListener('keydown', (e) => {
	if (e.target.matches('input, select, textarea') || e.ctrlKey || e.metaKey || e.altKey) return;
	if ((e.key === ' ' || e.key === 'Enter') && !revealed) {
		e.preventDefault();
		reveal();
	} else if (revealed && ['1', '2', '3', '4'].includes(e.key)) {
		grade(Number(e.key));
	}
});
document.addEventListener('visibilitychange', () => {
	// ao voltar para a aba depois de um tempo, cartões podem ter vencido
	if (document.visibilityState === 'visible' && prog && !revealed) next();
});

const sel = $('new-per-day');
sel.value = String(newPerDay);
if (!sel.value) sel.value = '20';
sel.addEventListener('change', () => {
	newPerDay = Number(sel.value);
	setPref('cg-new-per-day', sel.value);
	if (!revealed) next();
});

onSyncStatus((s) => {
	$('sync').textContent = s === 'syncing' ? 'Salvando…' : s === 'offline' ? 'Sem conexão: o progresso fica salvo neste aparelho e é enviado quando a internet voltar.' : 'Progresso salvo.';
});

function start(email) {
	$('login').hidden = true;
	$('login-title')?.remove();
	$('study').hidden = false;
	prog = new Progress(email);
	renderFilters();
	next();
	prog.pull().then(() => {
		if (!revealed) next();
	});
}

const email = getEmail();
if (email) start(email);
else {
	$('login').insertAdjacentHTML('beforebegin', '<h1 id="login-title">Cartões</h1>');
	renderLogin($('login'), start);
}
