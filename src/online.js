// Parties à distance, côté téléphone : appels au serveur et connexion en direct qui se répare seule.
import { CODE, shownName } from '../serveur/src/commun.js';
import { replay } from '../serveur/src/regles.js';

// Adresse du serveur, fixée à la construction (fichier .env.production). Vide : le jeu à distance reste caché.
export const SERVER = (import.meta.env?.VITE_SERVEUR || '').replace(/\/$/, '');
const PROTOCOL = 'prof-echecs';
const PING = 20000, SILENCE = 8000, WAITS = [500, 1000, 2000, 4000, 8000, 15000];

export const newToken = () => [...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, '0')).join('');

// Erreur dont le message peut être montré au joueur. `gone` : la partie n'existe pas ou plus.
// `now` : l'état actuel de la partie, quand le serveur n'a rien fait parce qu'elle avait changé.
export class OnlineError extends Error { constructor(text, gone = false, now = null) { super(text); this.gone = gone; this.now = now; } }
// Rien de ce que répond le serveur n'est gardé ni affiché sans avoir été vérifié.
export const WHY = ['mat', 'pat', 'materiel', 'repetition', 'cinquante', 'longue', 'accord', 'abandon'];
const COLORS = ['w', 'b'];
const UCI = /^[a-h][1-8][a-h][1-8][qrbn]?$/;
const OBJECT = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const need = (ok) => { if (!ok) throw new OnlineError('La réponse du serveur est illisible. Réessaie plus tard, ou mets l\'appli à jour.'); };
export function checkState(v) {
  need(OBJECT(v));
  const { n, color, foe, foeOnline, foeLeft, ok, host, moves, result, draw, again, expires } = v;
  need(Number.isInteger(n) && n > 0 && COLORS.includes(color) && (foe === null || typeof foe === 'string'));
  need([foeOnline, foeLeft, ok, host].every((x) => typeof x === 'boolean') && !(ok && !foe));
  need(Array.isArray(moves) && moves.length <= 1000 && moves.every((u) => typeof u === 'string' && UCI.test(u)));
  need(result === null || (OBJECT(result) && WHY.includes(result.why) && (result.winner === null || COLORS.includes(result.winner))));
  need([draw, again].every((x) => x === null || COLORS.includes(x)) && Number.isFinite(expires) && expires > 0);
  try { replay(moves); } catch { need(false); }
  // Un pseudo que cette version ne connaît pas (liste plus récente, ou serveur trafiqué) devient « Copain » : son texte n'est ni gardé ni affiché.
  return { n, color, foe: foe && shownName(foe), foeOnline, foeLeft, ok, host, moves, result: result && { winner: result.winner, why: result.why }, draw, again, expires };
}
export function checkCreated(v) {
  need(OBJECT(v) && typeof v.code === 'string' && CODE.test(v.code) && COLORS.includes(v.color));
  return { code: v.code, color: v.color };
}
async function post(path, data, server) {
  let r;
  try { r = await fetch(`${server}/parties${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data), signal: AbortSignal.timeout(12000) }); }
  catch { throw new OnlineError('Pas de réponse du serveur. Vérifie ta connexion Internet, puis réessaie.'); }
  if (r.ok) { try { return await r.json(); } catch { need(false); } }
  if (r.status === 409) { let now; try { now = await r.json(); } catch { need(false); } throw new OnlineError('La partie vient de changer.', false, checkState(now)); }
  if (r.status === 404) throw new OnlineError('Cette partie n\'existe pas ou n\'est plus disponible.', true);
  if (r.status === 429) throw new OnlineError('Trop d\'essais d\'un coup. Attends une minute, puis réessaie.');
  throw new OnlineError('Le serveur a un souci. Réessaie dans un moment.');
}
export const createGame = async (name, color, token, server = SERVER) => checkCreated(await post('', { name, color, token }, server));
export const joinGame = async (code, name, token, server = SERVER) => checkState(await post(`/${code}/rejoindre`, { name, token }, server));
export const readGame = async (code, token, server = SERVER) => checkState(await post(`/${code}/etat`, { token }, server));
export const cancelGame = (code, token, server = SERVER) => post(`/${code}/annuler`, { token }, server);
// Quitte pour de bon. Renvoie le dernier état, ou null s'il n'y a rien à garder ou si la partie n'existait déjà plus.
// `seen` : ce que le joueur voyait en décidant. Le serveur refuse si ce n'est plus vrai ; un serveur plus ancien n'en tient pas compte.
const sendQuit = async (code, token, server, seen) => { const v = await post(`/${code}/quitter`, { token, ...(seen && { vu: seen }) }, server); return OBJECT(v) && !Object.keys(v).length ? null : checkState(v); };
export async function quitGame(code, token, server = SERVER) {
  try { return await sendQuit(code, token, server); } catch (e) { if (e.gone) return null; throw e; }
}
// Refus, annulation ou départ : { left: true, last } si c'est fait, { left: false, state } si la partie existe encore.
// Un 404 ne suffit pas pour jeter la clé : c'est aussi la réponse à un refus arrivé après l'accord.
const depart = (send) => async (code, token, server = SERVER, seen) => {
  try { return { left: true, last: await send(code, token, server, seen) }; } catch (e) { if (e.now) return { left: false, state: e.now }; if (!e.gone) throw e; }
  try { return { left: false, state: await readGame(code, token, server) }; } catch (e) { if (e.gone) return { left: true, last: null }; throw e; }
};
export const tryCancel = depart(async (code, token, server) => { await cancelGame(code, token, server); return null; });
export const tryQuit = depart(sendQuit);
// Ce que je perds en quittant dépend de l'accord, du numéro de la partie et du résultat.
export const seenOf = (s) => ({ n: s.n, ok: s.ok, over: !!s.result });
export const stake = (s) => (s ? JSON.stringify(seenOf(s)) : '');

// Connexion en direct à une partie. Après une coupure, elle se rouvre seule et renvoie le coup resté en route.
//   onState(state) : nouvel état du serveur ; onLink(ok) : connecté ou non ; onGone(ailleurs) : la partie n'existe plus, ou est ouverte sur un autre appareil.
export class Link {
  constructor({ code, token, server = SERVER, onState, onLink = () => {}, onGone = () => {} }) {
    Object.assign(this, { code, token, server, onState, onLink, onGone, state: null, pending: null, tries: 0, closed: false });
    this.wake = () => { if (!globalThis.document?.hidden) this.check(3000); };
    globalThis.document?.addEventListener('visibilitychange', this.wake);
    globalThis.window?.addEventListener('online', this.wake);
    this.open();
  }
  open() {
    clearTimeout(this.retry);
    if (this.closed) return;
    const ws = new WebSocket(`${this.server.replace(/^http/, 'ws')}/parties/${this.code}/direct`, [PROTOCOL, this.token]);
    this.ws = ws; this.ready = false;
    this.expect(10000);
    ws.onmessage = ({ data }) => { if (ws === this.ws) this.receive(data); };
    ws.onclose = ({ code }) => {
      if (ws !== this.ws) return;
      // Même partie ouverte ailleurs (progression copiée sur un autre téléphone) : on lui laisse la place.
      if (code === 4409) { this.close(); this.onGone(true); } else this.lost();
    };
  }
  // Sans réponse dans ce délai, la connexion est considérée comme morte.
  expect(ms) { clearTimeout(this.silence); this.silence = setTimeout(() => this.lost(), ms); }
  receive(data) {
    clearTimeout(this.silence); clearTimeout(this.beat);
    this.beat = setTimeout(() => this.check(), PING);
    if (data === 'pong') return;
    let refused, state;
    // Message illisible : on coupe, puis on réessaie de moins en moins souvent, comme après une panne.
    try { const v = JSON.parse(data); state = checkState(v); refused = typeof v.refused === 'string' ? v.refused : undefined; } catch (e) { console.warn('Réponse refusée', e); this.lost(); return; }
    const first = !this.ready;
    this.adopt(state, refused); this.ready = true; this.tries = 0;
    if (first) { this.onLink(true); if (this.pending) this.send(this.pending); }
    this.onState(state, refused);
  }
  adopt(state, refused) {
    const p = this.pending;
    if (p && (refused || p.n !== state.n || state.moves.length > p.ply)) this.pending = null;
    this.state = state;
  }
  // Un état lu à part contredit la connexion en direct : on repart de lui, sur une connexion neuve.
  reopen(state) { if (this.closed) return; this.adopt(state); this.tries = 0; this.drop(); this.open(); }
  check(ms = SILENCE) {
    if (this.closed) return;
    if (this.ready && this.ws.readyState === WebSocket.OPEN) { this.ws.send('ping'); this.expect(ms); }
    else { this.tries = 0; this.drop(); this.open(); }
  }
  drop() {
    clearTimeout(this.silence); clearTimeout(this.beat); clearTimeout(this.retry);
    const ws = this.ws; this.ws = null; this.ready = false;
    try { ws?.close(); } catch { /* déjà fermée */ }
  }
  async lost() {
    if (this.closed) return;
    this.drop(); this.onLink(false);
    // Le navigateur ne dit pas pourquoi une connexion échoue : on demande si la partie existe encore.
    const turn = this.turn = {};
    try { await readGame(this.code, this.token, this.server); } catch (e) {
      if (e.gone && !this.closed) { this.close(); this.onGone(); return; }
    }
    if (this.closed || this.ws || turn !== this.turn) return;
    clearTimeout(this.retry);
    this.retry = setTimeout(() => this.open(), WAITS[Math.min(this.tries++, WAITS.length - 1)]);
  }
  send(msg) {
    if (!this.ready || this.ws.readyState !== WebSocket.OPEN) return false;
    this.ws.send(JSON.stringify(msg)); this.expect(SILENCE);
    return true;
  }
  // Un coup est gardé jusqu'à ce que le serveur le confirme.
  move(u) { this.pending = { t: 'move', n: this.state.n, ply: this.state.moves.length, u }; this.send(this.pending); }
  act(t) { return this.send({ t, n: this.state.n }); }
  get moves() { return this.pending ? [...this.state.moves, this.pending.u] : this.state.moves; }
  close() {
    this.closed = true; this.drop();
    globalThis.document?.removeEventListener('visibilitychange', this.wake);
    globalThis.window?.removeEventListener('online', this.wake);
  }
}

// Ce que l'appli retient d'une partie pour la liste, l'accueil et l'historique.
//   wait : l'invité attend une réponse ; ask : c'est à moi d'accepter ou de refuser.
export const summary = (s) => ({ color: s.color, foe: s.foe, count: s.moves.length, over: !!s.result, wait: !!s.foe && !s.ok && !s.host, ask: !!s.foe && !s.ok && s.host, mine: s.ok && !s.result && 'wb'[s.moves.length % 2] === s.color });
export function resultText({ result: r, color, foe }) {
  if (r.winner) {
    const win = r.winner === color;
    if (r.why === 'abandon') return { win, text: win ? `${foe} a abandonné : tu as gagné !` : 'Tu as abandonné.' };
    return { win, text: win ? 'Échec et mat, tu as gagné !' : `Échec et mat, ${foe} gagne.` };
  }
  return { win: null, text: { pat: 'Pat : partie nulle.', materiel: 'Nulle : plus assez de pièces pour mater.', repetition: 'Nulle : la même position est arrivée trois fois.', cinquante: 'Nulle : 50 coups sans prise ni coup de pion.', longue: 'Partie nulle : elle a atteint la limite de 1000 coups joués.', accord: 'Partie nulle, vous êtes d\'accord.' }[r.why] || 'Partie nulle.' };
}
