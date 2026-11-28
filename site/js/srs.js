// Agendador de repetição espaçada no modelo do Anki (SM-2 modificado, o agendador
// clássico do Anki, com os mesmos valores padrão das opções do baralho).
//
// Cartão novo -> etapas de aprendizado (1 min, 10 min) -> revisão com intervalo em dias.
// Na revisão, cada resposta multiplica o intervalo:
//   Errei   : volta a reaprender (etapa de 10 min), facilidade -20 pontos, intervalo vira 1 dia
//   Difícil : intervalo x 1,2, facilidade -15 pontos
//   Bom     : intervalo x facilidade (começa em 250%)
//   Fácil   : intervalo x facilidade x 1,3 (bônus), facilidade +15 pontos
// A facilidade nunca fica abaixo de 130%. Os cartões que você erra voltam na mesma
// sessão; os que acerta vão ficando cada vez mais espaçados.

export const MIN = 60 * 1000;
export const DAY = 24 * 60 * MIN;

export const CONFIG = {
	learnSteps: [1, 10], // minutos
	relearnSteps: [10], // minutos
	graduatingIvl: 1, // dias (Bom na última etapa)
	easyIvl: 4, // dias (Fácil num cartão novo)
	startEase: 2.5,
	minEase: 1.3,
	hardMul: 1.2,
	easyBonus: 1.3,
	lapseMul: 0, // novo intervalo após um erro = max(1, intervalo * lapseMul)
	maxIvl: 36500,
	dayStartsAt: 4, // como no Anki, o "dia" vira às 4h da manhã
	learnAhead: 20, // minutos: um cartão em aprendizado pode vir antes se não houver mais nada
};

export const AGAIN = 1, HARD = 2, GOOD = 3, EASY = 4;

// início do "dia de estudo" que contém `now` (4h da manhã, horário local)
export function dayStart(now, cfg = CONFIG) {
	const d = new Date(now);
	d.setHours(cfg.dayStartsAt, 0, 0, 0);
	if (d.getTime() > now) d.setDate(d.getDate() - 1);
	return d.getTime();
}

function dueInDays(now, days, cfg) {
	const d = new Date(dayStart(now, cfg));
	d.setDate(d.getDate() + days); // setDate respeita o horário de verão
	return d.getTime();
}

export function newState(cfg = CONFIG) {
	return { state: 'learn', step: 0, ivl: 0, ease: cfg.startEase, due: 0, reps: 0, lapses: 0, last: 0 };
}

function hardDelay(steps, step) {
	if (step === 0 && steps.length > 1) return (steps[0] + steps[1]) / 2;
	if (steps.length === 1) return Math.min(steps[0] * 1.5, steps[0] + 24 * 60);
	return steps[step];
}

function reviewIntervals(s, now, cfg) {
	const late = Math.max(0, Math.floor((dayStart(now, cfg) - dayStart(s.due, cfg)) / DAY));
	const cap = (x) => Math.min(cfg.maxIvl, x);
	const hard = cap(Math.max(s.ivl + 1, Math.round(s.ivl * cfg.hardMul)));
	const good = cap(Math.max(hard + 1, Math.round((s.ivl + late / 2) * s.ease)));
	const easy = cap(Math.max(good + 1, Math.round((s.ivl + late) * s.ease * cfg.easyBonus)));
	return { hard, good, easy };
}

// devolve o novo estado do cartão depois da resposta `grade` (1 a 4) no instante `now`
export function answer(prev, grade, now, cfg = CONFIG) {
	const s = { ...(prev || newState(cfg)) };
	const first = prev && prev.reps > 0 ? (prev.first ?? prev.last) : now;
	s.reps += 1;
	s.last = now;
	s.first = first;

	if (s.state === 'learn' || s.state === 'relearn') {
		const steps = s.state === 'learn' ? cfg.learnSteps : cfg.relearnSteps;
		const step = Math.min(s.step, steps.length - 1);
		if (grade === AGAIN) {
			s.step = 0;
			s.due = now + steps[0] * MIN;
		} else if (grade === HARD) {
			s.step = step;
			s.due = now + hardDelay(steps, step) * MIN;
		} else if (grade === GOOD && step + 1 < steps.length) {
			s.step = step + 1;
			s.due = now + steps[step + 1] * MIN;
		} else {
			// formatura: o cartão passa a ser de revisão, com intervalo em dias
			if (s.state === 'learn') s.ivl = grade === EASY ? cfg.easyIvl : cfg.graduatingIvl;
			else s.ivl = grade === EASY ? s.ivl + 1 : s.ivl;
			s.state = 'review';
			s.step = 0;
			s.due = dueInDays(now, s.ivl, cfg);
		}
		return s;
	}

	// cartão em revisão
	if (grade === AGAIN) {
		s.lapses += 1;
		s.ease = Math.max(cfg.minEase, s.ease - 0.2);
		s.ivl = Math.max(1, Math.round(s.ivl * cfg.lapseMul));
		s.state = 'relearn';
		s.step = 0;
		s.due = now + cfg.relearnSteps[0] * MIN;
		return s;
	}
	const iv = reviewIntervals(s, now, cfg);
	if (grade === HARD) {
		s.ivl = iv.hard;
		s.ease = Math.max(cfg.minEase, s.ease - 0.15);
	} else if (grade === GOOD) {
		s.ivl = iv.good;
	} else {
		s.ivl = iv.easy;
		s.ease = s.ease + 0.15;
	}
	s.due = dueInDays(now, s.ivl, cfg);
	return s;
}

// quanto tempo até o cartão voltar, para cada botão (o texto que aparece sob ele)
export function preview(prev, now, cfg = CONFIG) {
	const out = {};
	for (const g of [AGAIN, HARD, GOOD, EASY]) {
		const n = answer(prev, g, now, cfg);
		out[g] = n.state === 'review' ? { days: n.ivl } : { minutes: Math.round((n.due - now) / MIN) };
	}
	return out;
}

export function formatDelay(p) {
	if (p.minutes !== undefined) {
		if (p.minutes < 1) return '<1 min';
		if (p.minutes < 60) return `${p.minutes} min`;
		const h = p.minutes / 60;
		return `${Number.isInteger(h) ? h : h.toFixed(1).replace('.', ',')} h`;
	}
	const d = p.days;
	if (d < 30) return `${d} d`;
	if (d < 365) return `${(d / 30).toFixed(1).replace('.', ',').replace(',0', '')} mês`;
	return `${(d / 365).toFixed(1).replace('.', ',').replace(',0', '')} a`;
}

// Monta a fila do momento a partir da lista de cartões e do progresso.
// Retorna { learning, review, fresh, aheadLearning, nextLearnAt, newToday }.
export function buildQueue(cards, progress, now, opts = {}, cfg = CONFIG) {
	const newPerDay = opts.newPerDay ?? 20;
	const extraNew = opts.extraNew ?? 0;
	const today = dayStart(now, cfg);
	let newToday = 0;
	const learning = [], review = [], fresh = [], ahead = [];
	let nextLearnAt = null;

	for (const p of Object.values(progress)) if (p && (p.first ?? p.last) >= today) newToday++;

	for (const c of cards) {
		const p = progress[c.id];
		if (!p) {
			fresh.push(c);
			continue;
		}
		if (p.state === 'review') {
			if (p.due <= now) review.push(c);
		} else if (p.due <= now) {
			learning.push(c);
		} else {
			if (p.due <= now + cfg.learnAhead * MIN) ahead.push(c);
			if (nextLearnAt === null || p.due < nextLearnAt) nextLearnAt = p.due;
		}
	}
	const byDue = (a, b) => progress[a.id].due - progress[b.id].due;
	learning.sort(byDue);
	ahead.sort(byDue);
	// revisões atrasadas primeiro; depois, ordem estável
	review.sort(byDue);
	const allowed = Math.max(0, newPerDay - newToday) + extraNew;
	return { learning, review, fresh: fresh.slice(0, allowed), freshTotal: fresh.length, ahead, nextLearnAt, newToday };
}

// próximo cartão a mostrar (ou null quando não há nada para agora)
export function pickNext(q, lastId) {
	const notLast = (arr) => arr.find((c) => c.id !== lastId) || arr[0];
	if (q.learning.length) return notLast(q.learning);
	// intercala revisões e novos (como "misturar com revisões" do Anki)
	if (q.review.length && q.fresh.length) {
		return q.review.length >= q.fresh.length ? q.review[0] : q.fresh[0];
	}
	if (q.review.length) return q.review[0];
	if (q.fresh.length) return q.fresh[0];
	if (q.ahead.length) return notLast(q.ahead);
	return null;
}
