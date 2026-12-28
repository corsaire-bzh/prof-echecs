// Écrans « Jouer à distance » : la liste de mes parties, et une partie en direct.
import { Chess } from 'chess.js';
import { ENDS, SPECIALS, STARTS, newName, readCode, showCode, shownName } from '../serveur/src/commun.js';
import { IDLE } from '../serveur/src/regles.js';
import { Board, pieceSvg } from './board.js';
import { VAL, frSan } from './coach.js';
import { dayOf } from './daily.js';
import { Game, explained, split } from './game.js';
import { Link, OnlineError, SERVER, createGame, joinGame, newToken, readGame, resultText, seenOf, stake, summary, tryCancel, tryQuit } from './online.js';
import { store } from './store.js';
import { btn, coach, h, head, holdBack, icon, sheet } from './ui.js';

const MAX = 12, LIST = 20; // parties en cours ou en attente, et parties dans la liste, au-delà desquelles on n'en ajoute plus
// Chaque partie garde son numéro tant qu'elle est dans la liste. Une partie sans numéro (version plus ancienne, ou nouvelle) reçoit le suivant, la plus ancienne d'abord.
function numbered(list) {
  const used = new Set(), out = list.map((g) => { const ok = Number.isSafeInteger(g.no) && g.no > 0 && !used.has(g.no); if (ok) used.add(g.no); return ok ? g : { ...g, no: 0 }; });
  let last = Math.max(0, ...used);
  return out.reverse().map((g) => (g.no ? g : { ...g, no: ++last })).reverse();
}
const games = () => numbered(store.online.games);
// La liste n'est jamais coupée : chaque ligne porte la clé de sa partie. Seules les invitations refusées, qui n'ouvrent plus rien, sont limitées.
const changeGames = (fn) => store.changeOnline((v) => { let no = 0; return { ...v, games: numbered(fn(numbered(v.games))).filter((g) => !g.refused || ++no <= MAX) }; });
const patchGame = (code, data) => changeGames((list) => list.map((g) => (g.code === code ? { ...g, ...data } : g)));
const dropGame = (code) => changeGames((list) => list.filter((g) => g.code !== code));
const addGame = (g) => changeGames((list) => [{ since: Date.now(), ...g }, ...list.filter((x) => x.code !== g.code).sort((a, b) => a.over - b.over)]);
const saved = ({ code, token }) => games().some((g) => g.code === code && g.token === token);
// Pourquoi on ne peut pas ajouter de partie, ou ''. `code` : celui qu'on entre, dont l'essai précédent ne compte pas.
function full(code) {
  const all = games().filter((g) => !g.refused), playing = all.filter((g) => !g.over).length;
  const waiting = store.entries.filter((x) => x.code !== code && !all.some((g) => g.code === x.code)).length;
  if (playing >= MAX) return `Tu as déjà ${MAX} parties en cours. Finis-en une d'abord.`;
  if (playing + waiting >= MAX) return 'Tu as trop de parties en cours ou de codes qui attendent une réponse. Vérifie ta connexion Internet, puis réessaie dans une minute.';
  if (all.length + waiting >= LIST) return 'Ta liste de parties est pleine. Ouvre une partie finie, touche le menu en haut, puis « Quitter la partie ».';
  return '';
}
// Clé d'entrée d'un code, enregistrée avant l'envoi : si la réponse se perd, même appli fermée, la partie sera retrouvée.
function entryToken(code) {
  let entry;
  store.changeEntries((list) => { entry = { code, token: list.find((x) => x.code === code)?.token || newToken(), at: Date.now() }; return [entry, ...list.filter((x) => x.code !== code)]; });
  if (!entry || !store.entries.some((x) => x.token === entry.token && x.at === entry.at)) throw new OnlineError('Le téléphone n\'a plus de place pour enregistrer la partie. Libère un peu de mémoire, puis réessaie.');
  return entry.token;
}
const forgetEntry = (code) => { if (store.entries.some((x) => x.code === code)) store.changeEntries((list) => list.filter((x) => x.code !== code)); };
const RECENT = 60e3; // une demande partie depuis moins longtemps peut encore être en route
const label = (g) => (g.refused ? 'Invitation pas acceptée' : !g.foe ? 'En attente de ton copain' : g.ask ? 'À toi de répondre' : g.wait ? 'En attente de sa réponse' : g.over ? 'Partie finie' : g.mine ? 'À toi de jouer' : 'À ton copain de jouer');

// La partie finie rejoint « Mes progrès », pour pouvoir l'analyser : une seule fois par manche, vue à l'écran ou non.
// Renvoie faux si elle n'a pas pu être enregistrée. Sa date est celle de la fin, que le serveur ne prolonge plus.
// « lundi 4 janvier à 14 h 30 », à l'heure du téléphone, ou '' sans date sûre.
export function dateText(t) {
  const d = new Date(t ?? NaN);
  return Number.isNaN(d.getTime()) ? '' : `${d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })} à ${d.getHours()}\u00a0h\u00a0${String(d.getMinutes()).padStart(2, '0')}`;
}
// « Commencée aujourd'hui à 7 h 45 », ou '' pour une partie d'une version plus ancienne, qui ne le retenait pas.
function sinceText(t) {
  const text = dateText(t); if (!text) return '';
  const ago = dayOf() - dayOf(t);
  return `Commencée ${ago === 0 || ago === 1 ? text.replace(/^.* à /, ago ? 'hier à ' : 'aujourd\'hui à ') : `le ${text}`}`;
}
// Une ligne de « Mes parties » : ce qu'il y a à faire, contre qui, ma couleur, puis le repère de cette partie-là.
function gameRow(g, go) {
  const n = Math.ceil((g.count || 0) / 2), playing = g.foe && !g.ask && !g.wait && !g.refused;
  return h('button', { class: 'row', onclick: () => go(`friend/${g.code}`) }, h('div', { class: 'mine', html: pieceSvg(g.color === 'b' ? 'b' : 'w', 'k') }),
    h('span', {}, h('b', { class: (g.mine || g.ask) && !g.over && 'todo' }, label(g)), g.foe && h('div', {}, `Contre ${shownName(g.foe)}`),
      h('small', {}, `Tu as les ${g.color === 'b' ? 'noirs' : 'blancs'}${!playing ? '' : n ? `, ${n} coup${n > 1 ? 's' : ''}` : ', pas encore de coup'}`), h('small', {}, [`Partie ${g.no}`, sinceText(g.since)].filter(Boolean).join(' · '))));
}
const recordId = (code, s) => `${code}-${s.n}`;
function recordGame(code, s) {
  if (!s.result || s.moves.length < 2 || games().some((g) => g.code === code && g.recorded === s.n)) return true;
  const { win, text } = resultText(s), id = recordId(code, s);
  try {
    if (!store.addRecord({ ...new Game({ id, level: 'distance', color: s.color, moves: s.moves }).toJSON(), friend: s.foe, date: Math.min(Date.now(), s.expires - IDLE), win, text })) return false;
    patchGame(code, { recorded: s.n });
    return true;
  }
  catch (e) { console.error(e); return false; }
}
// Demande au serveur où en sont mes parties. Sans réseau, on garde ce qu'on sait.
async function refresh() {
  await Promise.all(games().filter((g) => !g.refused).map(async (g) => {
    try { const s = await readGame(g.code, g.token); recordGame(g.code, s); patchGame(g.code, summary(s)); }
    // L'invité dont l'appli était fermée doit apprendre qu'on ne l'a pas accepté.
    catch (e) { if (e.gone) { if (g.wait) patchGame(g.code, { refused: true, over: true, mine: false }); else dropGame(g.code); } }
  }));
  // Un code entré dont la réponse s'était perdue : si le serveur connaît la clé, la partie est à moi.
  // S'il répond qu'il ne la connaît pas, elle n'ouvrira jamais rien, sauf si une demande est encore en route.
  await Promise.all(store.entries.map(async ({ code, token, at }) => {
    const age = Math.abs(Date.now() - at); // au moment de la question, pas de la réponse
    let s;
    try { s = await readGame(code, token); } catch (e) {
      if (e.gone && age > RECENT && store.entries.some((x) => x.code === code && x.token === token && x.at === at)) forgetEntry(code);
      return;
    }
    if (!saved({ code, token })) addGame({ code, token, since: at, ...summary(s) });
    recordGame(code, s);
    if (saved({ code, token })) forgetEntry(code);
  }));
}
// La ligne de l'accueil, absente tant qu'aucun serveur n'est réglé.
export function onlineRow(go) {
  if (!SERVER) return null;
  const small = h('small'), em = h('em');
  const draw = () => {
    const all = games(), mine = all.filter((g) => g.mine), ask = all.find((g) => g.ask);
    small.textContent = ask ? `${shownName(ask.foe)} veut jouer avec toi` : mine.length > 1 ? `À toi de jouer dans ${mine.length} parties` : mine.length ? `À toi de jouer contre ${shownName(mine[0].foe)}` : 'Contre un copain, avec un code';
    em.textContent = ask ? 'Répondre' : mine.length ? 'Jouer' : 'Ouvrir';
  };
  draw(); if (games().length || store.entries.length) refresh().then(draw);
  return h('button', { class: 'row i-copains', onclick: () => go('friends') }, h('span', {}, 'Jouer à distance', small), em);
}

export function friendsScreen(root, _, go) {
  if (!SERVER) return go('', true);
  let color = 'r', busy = false, gone = false;
  const note = h('p', { class: 'soft', role: 'alert' }), list = h('div'), colors = h('div', { class: 'seg' });
  const field = (props) => h('input', { class: 'field', type: 'text', autocomplete: 'off', spellcheck: 'false', ...props });
  let me = store.online.name;
  const name = h('p', { class: 'pseudo', 'aria-live': 'polite' }), pick = btn('Au hasard', () => choose(newName(me)));
  const choose = (n) => { me = n; store.changeOnline((v) => ({ ...v, name: n })); note.textContent = ''; drawName(); };
  const option = (x) => h('option', { value: x }, x), blank = () => h('option', { value: '', disabled: true, hidden: true }, 'Choisir…');
  const start = h('select', { class: 'field', id: 'debut' }, blank(), STARTS.map(option));
  const end = h('select', { class: 'field', id: 'fin' }, blank(), ENDS.map(([title, list]) => h('optgroup', { label: title }, list.map(option))));
  const special = h('select', { class: 'field', id: 'special', 'aria-label': 'Surnoms spéciaux' }, blank(), SPECIALS.map(option));
  const parts = ENDS.flatMap(([, list]) => list), any = (list) => list[Math.floor(Math.random() * list.length)];
  // Une seule moitié choisie : l'autre est tirée au hasard, pour avoir toujours un pseudo entier.
  start.onchange = () => choose(`${start.value} ${end.value || any(parts)}`); end.onchange = () => choose(`${start.value || any(STARTS)} ${end.value}`); special.onchange = () => choose(special.value);
  const drawName = () => {
    name.textContent = me || 'Choisis ton pseudo';
    const own = SPECIALS.includes(me), first = own ? '' : STARTS.find((x) => me.startsWith(`${x} `)) || '';
    special.value = own ? me : ''; start.value = first; end.value = first ? me.slice(first.length + 1) : '';
  };
  const code = field({ id: 'code', placeholder: 'ABCD-EFGH', autocapitalize: 'characters' });
  const drawColors = () => colors.replaceChildren(...[['w', 'Blancs', pieceSvg('w', 'k')], ['b', 'Noirs', pieceSvg('b', 'k')], ['r', 'Au hasard', pieceSvg('w', 'n')]]
    .map(([c, n, svg]) => h('button', { 'aria-pressed': String(color === c), html: `${svg}${n}`, onclick: () => { color = c; drawColors(); } })));
  const drawList = () => {
    const all = games();
    list.replaceChildren(...(all.length ? [h('h2', {}, 'Mes parties'), h('div', { class: 'stack' }, all.map((g) => gameRow(g, go)))] : []));
  };
  // La partie existe sur le serveur, mais sa clé n'a pas pu entrer dans la liste : on n'ouvre pas une partie qu'on ne retrouverait pas.
  const unsaved = async (g, created) => {
    if (!created) return 'Partie trouvée, mais le téléphone n\'a pas pu l\'ajouter à ta liste. Libère un peu de mémoire, puis retape le même code.';
    const text = 'La partie n\'a pas pu être enregistrée sur ton téléphone. Libère un peu de mémoire, puis crée un nouveau code.';
    try { if ((await tryCancel(g.code, g.token)).left) return text; } catch { /* sans réponse, elle s'effacera seule */ }
    return `${text} L'invitation ratée s'effacera toute seule en 24 heures.`;
  };
  const run = async (work, entering) => {
    if (busy) return;
    if (!me) { note.textContent = 'Choisis d\'abord ton pseudo.'; pick.focus(); return; }
    const no = full(entering);
    if (no) { note.textContent = no; refresh().then(() => { if (!gone) drawList(); }); return; }
    busy = true; note.textContent = 'Connexion…';
    try {
      const g = await work(me); addGame(g);
      if (!saved(g)) throw new OnlineError(await unsaved(g, !entering));
      forgetEntry(g.code); if (!gone) go(`friend/${g.code}`);
    }
    catch (e) { if (!(e instanceof OnlineError)) console.error(e); note.textContent = e instanceof OnlineError ? e.message : 'Quelque chose n\'a pas marché. Réessaie.'; }
    busy = false;
  };
  const create = () => run(async (me) => { const token = newToken(), r = await createGame(me, color, token); return { code: r.code, token, color: r.color, foe: null, count: 0, over: false, mine: false }; });
  const join = () => {
    const c = readCode(code.value);
    if (!c) { note.textContent = 'Le code a 8 lettres ou chiffres, comme ABCD-EFGH. Il n\'y a ni 0, ni O, ni 1, ni I, ni L.'; return; }
    const known = games().find((g) => g.code === c);
    if (known) { go(`friend/${c}`); return; }
    run(async (me) => {
      const token = entryToken(c);
      try { return { code: c, token, ...summary(await joinGame(c, me, token)) }; }
      catch (e) { if (e.gone) forgetEntry(c); throw e.gone ? new OnlineError('Ce code ne marche pas. Il est peut-être mal recopié, déjà utilisé, ou vieux de plus de 24 heures.') : e; }
    }, c);
  };
  drawName(); drawColors(); drawList(); refresh().then(() => { if (!gone) drawList(); });
  root.append(head('Jouer à distance'), list, h('h2', {}, 'Ton pseudo'), name, pick, h('div', { class: 'halves' }, h('label', {}, 'Début', start), h('label', {}, 'Fin', end)), h('label', { class: 'special' }, 'Surnoms spéciaux', special), h('p', { class: 'soft' }, 'Ton copain le verra. Dis-le-lui, pour qu\'il sache que c\'est bien toi.'), note,
    h('h2', {}, 'Inviter un copain'), h('p', { class: 'soft' }, 'Tu joues les'), colors, h('div', { style: 'margin-top:10px' }, btn('Créer un code', create, 'go')),
    h('h2', {}, h('label', { for: 'code' }, 'J\'ai reçu un code')), h('form', { class: 'stack', onsubmit: (e) => { e.preventDefault(); join(); } }, code, h('button', { class: 'btn' }, 'Rejoindre')));
  return () => { gone = true; };
}

const REFUSED = 'L\'invitation n\'a pas été acceptée. Si c\'est une erreur, demande un nouveau code à ton copain.';
export function friendScreen(root, _, go, code) {
  const mine = games().find((g) => g.code === code);
  if (!SERVER || !mine) return go.up(SERVER ? 'friends' : '');
  if (mine.refused) { dropGame(code); root.append(head('À distance'), h('p', {}, REFUSED), btn('Mes parties', () => go.up('friends'), 'go')); return; }
  let shown = '', orientation = null, linked = false, slow, note = '', asking = null, leaving = false, here = true;
  // answering : ma réponse à l'invité est partie ; vanished : la partie a disparu pendant mon départ ; late : mon refus est arrivé trop tard.
  let answering = false, vanished = false, late = false;
  const who = h('b'), status = h('span', { class: 'soft' }), took = h('div', { class: 'took' }), boardEl = h('div'), strip = h('div', { class: 'strip' }), prof = coach();
  const table = h('div', { hidden: true, style: 'display:contents' }, h('div', { class: 'who friend' }, who, status, took), boardEl, strip), wait = h('div');
  const menuBtn = h('button', { class: 'icon', 'aria-label': 'Menu', html: icon('menu'), onclick: () => menu() });
  root.append(head([`Partie ${mine.no}`, h('small', {}, sinceText(mine.since) || 'À distance')], menuBtn), wait, table, prof);
  const board = new Board(boardEl, (mv) => { note = ''; late = false; link.move(mv.from + mv.to + (mv.promotion || '')); draw(); });
  prof.say('Connexion à la partie…');

  const link = new Link({ code, token: mine.token,
    onState: (s, refused) => {
      // Le coup est arrivé pendant la question : plus rien à perdre, on part comme demandé. Refusé, on reste pour le dire.
      if (asking && !link.pending) { const { d, out } = asking, open = d.open; asking = null; d.close(); if (open && !refused) { patchGame(code, summary(s)); recordGame(code, s); return out(); } }
      patchGame(code, summary(s));
      if (refused) answering = false;
      note = refused === 'deja' ? 'Tu as déjà proposé la nulle. Joue d\'abord un coup.' : refused === 'illegal' ? 'Ce coup n\'est pas possible.' : refused ? note : '';
      recordGame(code, s);
      draw();
    },
    // Une coupure d'une seconde ne mérite pas d'alerte.
    onLink: (ok) => { clearTimeout(slow); if (!leaving) answering = false; if (ok) { linked = true; if (link?.state) draw(); } else slow = setTimeout(() => { linked = false; draw(); }, 1500); },
    onGone: (elsewhere) => {
      asking?.d.close(); asking = null;
      clearTimeout(slow);
      if (leaving) { vanished = !elsewhere; return; }
      if (elsewhere) return taken();
      const known = games().find((g) => g.code === code), s = link?.state;
      const why = (s ? !!s.foe && !s.ok && !s.host : known?.wait) ? REFUSED : s?.foe && !s.ok ? 'Ton copain est reparti avant ta réponse. Crée un nouveau code pour l\'inviter.' : s?.expires <= Date.now() && dateText(s.expires) ? `Cette partie n'existe plus : elle était gardée jusqu'au ${dateText(s.expires)}.` : 'Cette partie n\'existe plus. Une partie s\'efface quand personne n\'y joue pendant longtemps.';
      wait.replaceChildren(); board.set({ fen: board.fen || new Chess().fen(), orientation: orientation || 'w' }); menuBtn.hidden = true;
      remove(s, () => prof.say(why, { kind: 'warn', actions: [['Mes parties', () => go.up('friends')]] }));
    } });

  // Un coup pas encore confirmé serait perdu en partant : on prévient d'abord. Bouton Retour d'Android compris.
  const warn = (out) => {
    if (!link.pending || link.closed) return false;
    asking = { out, d: sheet('Ton coup n\'est pas encore parti', [['Rester', null, 'go'], ['Partir quand même', out]], ['Si tu pars maintenant, il peut être perdu. Il faudra alors revenir le jouer.']) };
    return true;
  };
  holdBack(warn);
  const leaveTo = (route) => { const out = () => go.up(route); if (!warn(out)) out(); };
  const taken = () => prof.say('Cette partie est ouverte sur un autre appareil.', { kind: 'warn', actions: [['Mes parties', () => go.up('friends')]] });

  // Avant de perdre une partie finie (départ ou revanche) : si elle n'a pas pu être enregistrée, on le dit, et on peut réessayer.
  function keep(s, then, anyway) {
    if (!s || recordGame(code, s) || !here) return then();
    prof.say(['Le téléphone n\'a pas réussi à ranger cette partie finie dans « Mes progrès ».', 'Touche « Réessayer ». Si ça ne marche pas, demande à un adulte. Si tu continues sans elle, elle sera perdue.'], { kind: 'warn', actions: [['Réessayer', () => keep(s, then, anyway)], anyway] });
  }
  const remove = (s, then) => keep(s, () => { dropGame(code); then(); }, ['Partir', () => { dropGame(code); go.up('friends'); }]);
  function draw() {
    const s = link.state;
    if (!s) { if (!linked) prof.say('Pas de connexion. Je réessaie tout seul…', { kind: 'warn' }); return; }
    table.hidden = !s.ok;
    if (!s.foe) return invite(s);
    wait.replaceChildren();
    if (!s.ok) return answer(s);
    const g = new Game({ moves: link.moves, color: s.color }), turn = g.chess.turn(), myTurn = !s.result && turn === s.color;
    if (orientation === null || shown.split('|')[0] !== String(s.n)) orientation = s.color;
    // Ne redessine l'échiquier que s'il change : une nouvelle de l'autre joueur ne doit pas annuler la pièce que je tiens.
    const key = `${s.n}|${link.moves.join()}|${orientation}|${myTurn && !link.pending}`;
    if (key !== shown) {
      shown = key;
      const last = link.moves.length ? split(link.moves.at(-1)) : null;
      board.fen = g.fen;
      board.set({ fen: g.fen, orientation, last: last && [last.from, last.to], movable: myTurn && !link.pending ? s.color : null });
      strip.replaceChildren(...g.sans.flatMap((x, i) => [i % 2 ? null : h('i', {}, `${i / 2 + 1}.`), h('span', { class: i + 1 === g.ply ? 'on' : '', style: 'padding:8px 7px;border-radius:8px' }, frSan(x))]).filter(Boolean));
      if (!g.ply) strip.append(h('span', { class: 'soft' }, ' Vos coups s\'afficheront ici'));
      strip.scrollLeft = strip.scrollWidth;
      const foe = s.color === 'w' ? 'b' : 'w', count = {}; let score = 0;
      for (const p of g.chess.board().flat()) if (p && p.type !== 'k') { if (p.color === foe) count[p.type] = (count[p.type] || 0) + 1; score += VAL[p.type] * (p.color === s.color ? 1 : -1); }
      took.innerHTML = Object.entries({ q: 1, r: 2, b: 2, n: 2, p: 8 }).map(([t, n]) => pieceSvg(foe, t).repeat(Math.max(0, n - (count[t] || 0)))).join('') + (score ? `<span>${score > 0 ? '+' : '−'}${Math.abs(score)}</span>` : '');
    }
    who.textContent = s.foe; status.textContent = !linked ? '' : s.foeLeft ? 'a quitté la partie' : s.foeOnline ? 'en ligne' : 'hors ligne';
    if (!linked) return prof.say(['Connexion perdue. Je réessaie tout seul…', link.pending ? 'Ton coup partira dès que le réseau revient. Laisse l\'appli ouverte.' : 'La partie est gardée sur le serveur.'], { kind: 'warn' });
    if (s.result) return finish(s);
    if (s.draw && s.draw !== s.color) return prof.say(`${s.foe} te propose la partie nulle.`, { actions: [['Accepter', () => link.act('draw')], ['Continuer', () => link.act('refuse')]] });
    const lines = [note, late && 'Ton refus est arrivé trop tard : la partie a commencé. Pour partir, touche « Quitter la partie » dans le menu.', s.draw && `Tu as proposé la partie nulle : ${s.foe} doit répondre.`];
    if (link.pending) lines.push('J\'envoie ton coup…');
    else if (myTurn) lines.push(g.chess.isCheck() ? 'Échec ! Protège ton roi.' : 'À toi de jouer.');
    else lines.push(`${s.foe} doit jouer.`, !s.foeOnline && `Tu peux fermer l'appli : la partie t'attendra ${s.expires > Date.now() && dateText(s.expires) ? `jusqu'au ${dateText(s.expires)}` : 'plusieurs jours'}.`);
    prof.say(lines.filter(Boolean));
  }
  function finish(s) {
    const { win, text } = resultText(s), asked = s.again === s.color;
    const actions = [asked || s.foeLeft ? null : [s.again ? 'Accepter la revanche' : 'Revanche', () => { const again = () => link.act('again'); keep(s, again, ['Revanche quand même', again]); }], store.record(recordId(code, s)) && ['Analyser', () => go(`analysis/${recordId(code, s)}`)]].filter(Boolean);
    prof.say([explained(text), s.foeLeft ? `${s.foe} a quitté la partie.` : asked ? `Revanche proposée : ${s.foe} doit répondre.` : s.again && `${s.foe} veut une revanche, couleurs inversées !`].filter(Boolean), { kind: win ? 'good' : '', actions });
  }
  // L'invité a entré le code : la partie ne commence qu'avec l'accord de celui qui a invité.
  function answer(s) {
    if (!linked) return prof.say('Pas de connexion. Je réessaie tout seul…', { kind: 'warn' });
    if (!s.host) return prof.say([`Partie trouvée ! ${s.foe} doit encore accepter de jouer avec toi.`, 'Dis-lui ton pseudo, pour qu\'il sache que c\'est toi. Tu peux fermer l\'appli : la partie restera dans ta liste.']);
    prof.say([`${s.foe} veut jouer avec toi, mais ce n'est peut-être pas ton copain. Demande-lui de vive voix s'il vient de rejoindre.`, 'S\'il dit non, refuse.'], { actions: [
      ['Accepter', accept], ['Refuser', refuse]] });
    // Une seule réponse à la fois : « Refuser » juste après « Accepter » arriverait trop tard.
    if (answering) for (const b of prof.querySelectorAll('button')) b.disabled = true;
  }
  function accept() {
    if (answering) return;
    if (!link.act('accept')) { prof.say('Pas de connexion : réessaie quand elle sera revenue.', { kind: 'warn' }); return; }
    answering = true; draw();
  }
  async function refuse() {
    if (answering) return;
    answering = true; draw();
    await depart(tryCancel, 'La demande n\'est pas encore refusée.', 'Répondre');
  }
  // Refus, annulation ou départ. Le joueur a pu changer d'écran entre-temps : les données suivent, mais on ne le déplace pas.
  // Renvoie l'état de la partie si elle existe encore et que l'écran est toujours là.
  async function depart(send, failed, again) {
    leaving = true;
    let r, error;
    try { r = await send(code, mine.token); } catch (e) { error = e; }
    if (error && vanished) r = { left: true, last: null };
    leaving = answering = false;
    if (r?.left) {
      link.close(); clearTimeout(slow); menuBtn.hidden = true;
      remove(r.last || link.state, () => { if (here) go.up('friends'); });
      return;
    }
    if (r) { recordGame(code, r.state); patchGame(code, summary(r.state)); }
    if (!here) return;
    if (link.closed) { taken(); return; }
    if (error) { prof.say([error.message, failed], { kind: 'warn', actions: [[again, draw]] }); return; }
    late = send === tryCancel && r.state.ok;
    link.reopen(r.state); draw();
    return r.state;
  }
  // `changed` : la partie a changé depuis la question, donc on la repose.
  function askQuit(s = link.state, changed = false) {
    const playing = s?.ok && !s.result;
    sheet('Quitter la partie ?', [['Rester', null, 'go'], ['Quitter', () => leaveGame(s)]], [changed && 'La partie vient de changer.', playing ? `Tu abandonnes, et ${s.foe} gagne.` : null, 'Elle disparaîtra de ta liste. Tu ne pourras plus y revenir, ni jouer la revanche.'].filter(Boolean));
  }
  // `asked` : l'état que la question décrivait.
  async function leaveGame(asked) {
    const seen = stake(asked);
    if (stake(link.state) !== seen) { askQuit(link.state, true); return; }
    prof.say('Je préviens le serveur…');
    // La connexion en direct peut avoir du retard : on relit d'abord la partie, pour ne jamais abandonner sans le savoir.
    // Le serveur vérifie encore au moment de partir ; un serveur plus ancien ne le fait pas, d'où cette lecture.
    const send = async (code, token) => {
      try { const state = await readGame(code, token); if (stake(state) !== seen) return { left: false, state }; } catch (e) { if (!e.gone) throw e; }
      return tryQuit(code, token, SERVER, seenOf(asked));
    };
    const now = await depart(send, 'La partie reste dans ta liste : tu pourras la quitter plus tard.', 'Continuer');
    if (now) askQuit(now, true);
  }
  function invite(s) {
    const text = `Viens jouer aux échecs avec moi ! Dans l'appli Prof d'échecs, touche « Jouer à distance » et entre le code ${showCode(code)} (valable 24 heures).`;
    if (!wait.children.length) {
      const copy = btn('Copier l\'invitation', async () => { try { await navigator.clipboard.writeText(text); copy.textContent = 'Copié !'; } catch { copy.textContent = 'Recopie le code à la main'; } setTimeout(() => { copy.textContent = 'Copier l\'invitation'; }, 2500); }, 'go');
      const cancel = btn('Annuler l\'invitation', async () => { cancel.disabled = true; await depart(tryCancel, 'L\'invitation n\'est pas encore annulée.', 'Compris'); cancel.disabled = false; });
      wait.append(h('p', { class: 'soft', style: 'margin-top:18px' }, 'Donne ce code à ton copain seulement, à personne d\'autre :'), h('div', { class: 'code' }, showCode(code)), h('div', { class: 'stack', style: 'margin-bottom:14px' }, copy, cancel));
    }
    prof.say(linked ? [`Tu as les ${s.color === 'w' ? 'blancs' : 'noirs'}. Quand ton copain aura tapé le code, je te demanderai si c\'est bien lui.`, 'Il marche une seule fois, pendant 24 heures.'] : 'Pas de connexion. Je réessaie tout seul…', { kind: linked ? '' : 'warn' });
  }
  function menu() {
    const s = link.state, playing = s?.ok && !s.result;
    sheet('Partie', [
      s?.ok && ['Retourner l\'échiquier', () => { orientation = orientation === 'w' ? 'b' : 'w'; draw(); }],
      playing && !s.draw && ['Proposer la nulle', () => link.act('draw')],
      playing && ['Abandonner', () => sheet('Abandonner la partie ?', [['Continuer à jouer', null, 'go'], ['Abandonner', () => { if (!link.act('resign')) prof.say('Pas de connexion : réessaie quand elle sera revenue.', { kind: 'warn' }); }]], [`${s.foe} gagnera la partie.`])],
      s?.foe && (s.ok || !s.host) && ['Quitter la partie', () => askQuit()],
      ['Mes parties', () => leaveTo('friends')], ['Fermer'],
    ].filter(Boolean));
  }
  return () => { here = false; holdBack(null); clearTimeout(slow); link.close(); };
}
