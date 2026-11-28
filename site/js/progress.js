// Formato do progresso e regra de mescla, usados no navegador e no servidor.
//
// progresso = { [idDoCartao]: estado }
// estado    = { state: 'learn'|'review'|'relearn', step, ivl (dias), ease, due (ms),
//               reps, lapses, last (ms da última resposta), first (ms da primeira) }
//
// Mescla: para cada cartão, vale o estado com a resposta mais recente (`last`).
// Assim, estudar no celular e no computador não perde nada: cada cartão fica com
// a última vez em que foi respondido, em qualquer aparelho.

const ID_RE = /^[a-z0-9-]{1,48}$/;
const STATES = new Set(['learn', 'review', 'relearn']);
const MAX_CARDS = 2000;

function num(v) {
	return typeof v === 'number' && Number.isFinite(v);
}

export function validState(s) {
	return (
		s !== null &&
		typeof s === 'object' &&
		STATES.has(s.state) &&
		num(s.step) && s.step >= 0 && s.step < 20 &&
		num(s.ivl) && s.ivl >= 0 && s.ivl < 100000 &&
		num(s.ease) && s.ease >= 1 && s.ease < 10 &&
		num(s.due) && num(s.last) &&
		num(s.reps) && s.reps >= 0 &&
		num(s.lapses) && s.lapses >= 0 &&
		(s.first === undefined || num(s.first))
	);
}

export function validCards(cards) {
	if (cards === null || typeof cards !== 'object' || Array.isArray(cards)) return false;
	const keys = Object.keys(cards);
	if (keys.length > MAX_CARDS) return false;
	return keys.every((k) => ID_RE.test(k) && validState(cards[k]));
}

// só os campos conhecidos seguem adiante (nada além do progresso é guardado)
function clean(s) {
	return {
		state: s.state, step: s.step, ivl: s.ivl, ease: s.ease,
		due: s.due, reps: s.reps, lapses: s.lapses, last: s.last,
		first: num(s.first) ? s.first : s.last,
	};
}

export function mergeProgress(a, b) {
	const out = {};
	for (const src of [a || {}, b || {}]) {
		for (const [id, s] of Object.entries(src)) {
			if (!ID_RE.test(id) || !validState(s)) continue;
			if (!out[id] || s.last > out[id].last) out[id] = clean(s);
		}
	}
	return out;
}
