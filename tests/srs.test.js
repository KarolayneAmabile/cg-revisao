import { test } from 'node:test';
import assert from 'node:assert/strict';
import { answer, preview, buildQueue, pickNext, dayStart, AGAIN, HARD, GOOD, EASY, MIN, DAY } from '../site/js/srs.js';
import { CARDS } from '../site/js/cards.js';

const T0 = new Date(2026, 10, 28, 10, 0, 0).getTime(); // 28/11 10h local

test('cartão novo: etapas de 1 e 10 min, depois 1 dia', () => {
	let s = answer(undefined, GOOD, T0);
	assert.equal(s.state, 'learn');
	assert.equal(s.due - T0, 10 * MIN);
	s = answer(s, GOOD, T0 + 10 * MIN);
	assert.equal(s.state, 'review');
	assert.equal(s.ivl, 1);
	assert.equal(s.due, dayStart(T0) + DAY); // amanhã às 4h
});

test('novo: Errei volta em 1 min, Difícil em 6 min, Fácil gradua em 4 dias', () => {
	const p = preview(undefined, T0);
	assert.deepEqual(p[AGAIN], { minutes: 1 });
	assert.deepEqual(p[HARD], { minutes: 6 });
	assert.deepEqual(p[GOOD], { minutes: 10 });
	assert.deepEqual(p[EASY], { days: 4 });
});

test('revisão: intervalos crescem com a facilidade e respeitam Difícil < Bom < Fácil', () => {
	let s = answer(undefined, EASY, T0); // 4 dias, ease 2.5
	const t = s.due;
	const p = preview(s, t);
	assert.ok(p[HARD].days < p[GOOD].days && p[GOOD].days < p[EASY].days);
	assert.equal(p[GOOD].days, 10); // 4 * 2.5
	s = answer(s, GOOD, t);
	assert.equal(s.ivl, 10);
	assert.equal(s.ease, 2.5);
	s = answer(s, EASY, s.due);
	assert.equal(s.ivl, Math.round(10 * 2.5 * 1.3));
	assert.ok(Math.abs(s.ease - 2.65) < 1e-9);
});

test('revisão: Errei vira reaprendizado, reduz facilidade e volta a 1 dia', () => {
	let s = answer(undefined, EASY, T0);
	s = answer(s, GOOD, s.due); // 10 d
	s = answer(s, AGAIN, s.due);
	assert.equal(s.state, 'relearn');
	assert.equal(s.lapses, 1);
	assert.ok(Math.abs(s.ease - 2.3) < 1e-9);
	assert.equal(s.ivl, 1);
	const t = s.due;
	s = answer(s, GOOD, t);
	assert.equal(s.state, 'review');
	assert.equal(s.ivl, 1);
});

test('facilidade nunca abaixo de 130%', () => {
	let s = answer(undefined, EASY, T0);
	for (let i = 0; i < 20; i++) {
		s = answer(s, AGAIN, s.due);
		s = answer(s, GOOD, s.due);
	}
	assert.equal(s.ease, 1.3);
});

test('fila: limita novos por dia e prioriza aprendizado vencido', () => {
	const cards = CARDS.slice(0, 30);
	const prog = {};
	let q = buildQueue(cards, prog, T0, { newPerDay: 5 });
	assert.equal(q.fresh.length, 5);
	for (const c of cards.slice(0, 5)) prog[c.id] = answer(undefined, GOOD, T0);
	q = buildQueue(cards, prog, T0 + 11 * MIN, { newPerDay: 5 });
	assert.equal(q.fresh.length, 0); // os 5 do dia já foram
	assert.equal(q.learning.length, 5);
	assert.equal(pickNext(q).id, cards[0].id);
	q = buildQueue(cards, prog, T0 + 11 * MIN, { newPerDay: 5, extraNew: 10 });
	assert.equal(q.fresh.length, 10);
});

test('ids dos cartões são únicos e válidos', () => {
	const ids = new Set();
	for (const c of CARDS) {
		assert.match(c.id, /^[a-z0-9-]{1,48}$/);
		assert.ok(!ids.has(c.id), 'id repetido: ' + c.id);
		ids.add(c.id);
		assert.ok(c.q && c.a);
	}
});
