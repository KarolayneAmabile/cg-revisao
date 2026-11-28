import { CARDS, DECKS } from './cards.js';
import { getEmail, logout, Progress } from './store.js';
import { renderLogin, deckStats, esc } from './ui.js';

const loginBox = document.getElementById('login');
const dash = document.getElementById('dash');

function start(email) {
	loginBox.hidden = true;
	dash.hidden = false;
	const prog = new Progress(email);
	const draw = () => {
		const now = Date.now();
		const all = deckStats(CARDS, prog.cards, now);
		const rows = Object.entries(DECKS)
			.map(([key, d]) => {
				const s = deckStats(CARDS.filter((c) => c.deck === key), prog.cards, now);
				const pend = s.vencidos + s.aprendendo;
				return `<a class="tile" href="cartoes.html?baralho=${key}">
					<strong>${esc(d.name)}</strong>
					<span>${s.total} cartões · ${s.novos} novos · ${pend} para revisar · ${s.maduros} maduros</span>
				</a>`;
			})
			.join('');
		dash.querySelector('#who').textContent = email;
		dash.querySelector('#stats').innerHTML = `
			<div><b>${all.novos}</b><span>novos</span></div>
			<div><b>${all.vencidos + all.aprendendo}</b><span>para revisar</span></div>
			<div><b>${all.hoje}</b><span>estudados hoje</span></div>`;
		dash.querySelector('#decks').innerHTML = rows;
	};
	draw();
	prog.pull().then(draw);
}

dash.querySelector('#logout').addEventListener('click', () => {
	logout();
	location.reload();
});

const email = getEmail();
if (email) start(email);
else renderLogin(loginBox, start);
