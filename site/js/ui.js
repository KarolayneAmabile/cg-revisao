// Pedaços de interface compartilhados: formulário de e-mail e estatísticas.
import { EMAIL_RE, setEmail } from './store.js';
import { dayStart } from './srs.js';

export function esc(s) {
	return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

// Formulário de entrada. Chama onDone(email) depois de salvar.
export function renderLogin(container, onDone) {
	container.innerHTML = `
		<form class="panel" novalidate>
			<label for="email">Seu e-mail</label>
			<p class="small muted" style="margin:0 0 10px">Serve só para guardar seu progresso nos cartões e continuar de onde parou em outro aparelho. Não há senha nem envio de e-mails.</p>
			<input id="email" type="email" inputmode="email" autocomplete="email" autocapitalize="none" spellcheck="false" placeholder="voce@exemplo.com" required>
			<p class="error small" role="alert" hidden></p>
			<div class="row" style="margin-top:12px"><button class="btn" type="submit">Entrar</button></div>
		</form>`;
	const form = container.querySelector('form');
	const input = form.querySelector('input');
	const err = form.querySelector('.error');
	form.addEventListener('submit', (e) => {
		e.preventDefault();
		const v = input.value.trim().toLowerCase();
		if (!EMAIL_RE.test(v)) {
			err.textContent = 'Confira o e-mail: ele precisa ter o formato nome@dominio.com.';
			err.hidden = false;
			input.focus();
			return;
		}
		setEmail(v);
		onDone(v);
	});
}

// Contagens por baralho: novos, para revisar agora, em aprendizado e "maduros" (intervalo ≥ 21 dias, como no Anki)
export function deckStats(cards, progress, now) {
	const s = { total: 0, novos: 0, vencidos: 0, aprendendo: 0, maduros: 0, vistos: 0, hoje: 0 };
	const today = dayStart(now);
	for (const c of cards) {
		s.total++;
		const p = progress[c.id];
		if (!p) {
			s.novos++;
			continue;
		}
		s.vistos++;
		if (p.last >= today) s.hoje++;
		if (p.state !== 'review') s.aprendendo++;
		else if (p.due <= now) s.vencidos++;
		if (p.state === 'review' && p.ivl >= 21) s.maduros++;
	}
	return s;
}
