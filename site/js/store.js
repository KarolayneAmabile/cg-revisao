// Conta (só o e-mail) e progresso dos cartões, com cópia local e sincronização.
//
// O progresso fica primeiro no aparelho (localStorage), para funcionar sem internet,
// e é enviado ao servidor logo depois de cada resposta. O servidor devolve a mescla
// com o que já tinha (de outros aparelhos), que passa a ser a cópia local.

import { mergeProgress } from './progress.js';

const EMAIL_KEY = 'cg-email';
const progKey = (email) => 'cg-progress:' + email;
const dirtyKey = (email) => 'cg-dirty:' + email;

function lsGet(k) {
	try {
		return localStorage.getItem(k);
	} catch {
		return null;
	}
}
function lsSet(k, v) {
	try {
		if (v === null) localStorage.removeItem(k);
		else localStorage.setItem(k, v);
	} catch {
		/* aba anônima ou armazenamento cheio: segue só com o servidor */
	}
}

export const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;

export function getEmail() {
	return lsGet(EMAIL_KEY) || '';
}

export function setEmail(email) {
	lsSet(EMAIL_KEY, email.trim().toLowerCase());
}

export function logout() {
	lsSet(EMAIL_KEY, null);
}

export function loadLocal(email) {
	try {
		return mergeProgress(JSON.parse(lsGet(progKey(email)) || '{}'), {});
	} catch {
		return {};
	}
}

function saveLocal(email, cards) {
	lsSet(progKey(email), JSON.stringify(cards));
}

const listeners = new Set();
export function onSyncStatus(fn) {
	listeners.add(fn);
	return () => listeners.delete(fn);
}
function status(s) {
	for (const fn of listeners) fn(s);
}

export class Progress {
	constructor(email) {
		this.email = email;
		this.cards = loadLocal(email);
		this.timer = null;
		this.inflight = null;
		this.version = 0;
		window.addEventListener('online', () => this.push());
		document.addEventListener('visibilitychange', () => {
			if (document.visibilityState === 'hidden') this.push();
		});
	}

	// busca o que está no servidor e junta com o local (e envia o que só existe aqui)
	async pull() {
		status('syncing');
		try {
			const r = await fetch('/api/progress?email=' + encodeURIComponent(this.email), { cache: 'no-store' });
			if (!r.ok) throw new Error('HTTP ' + r.status);
			const data = await r.json();
			this.cards = mergeProgress(this.cards, data.cards);
			saveLocal(this.email, this.cards);
			if (lsGet(dirtyKey(this.email))) await this.push();
			else status('ok');
		} catch {
			status('offline');
		}
		return this.cards;
	}

	set(id, state) {
		this.cards[id] = state;
		this.version++;
		saveLocal(this.email, this.cards);
		lsSet(dirtyKey(this.email), '1');
		clearTimeout(this.timer);
		this.timer = setTimeout(() => this.push(), 800);
	}

	async push() {
		clearTimeout(this.timer);
		if (!lsGet(dirtyKey(this.email))) return;
		if (this.inflight) return this.inflight;
		status('syncing');
		const sent = this.version;
		const body = JSON.stringify({ email: this.email, cards: this.cards });
		this.inflight = (async () => {
			try {
				const r = await fetch('/api/progress', {
					method: 'PUT',
					headers: { 'Content-Type': 'application/json' },
					body,
					keepalive: body.length < 60000,
				});
				if (!r.ok) throw new Error('HTTP ' + r.status);
				const data = await r.json();
				this.cards = mergeProgress(this.cards, data.cards);
				saveLocal(this.email, this.cards);
				// respostas dadas durante o envio seguem marcadas e vão no próximo
				if (this.version === sent) lsSet(dirtyKey(this.email), null);
				else this.timer = setTimeout(() => this.push(), 300);
				status('ok');
			} catch {
				status('offline');
			} finally {
				this.inflight = null;
			}
		})();
		return this.inflight;
	}
}
