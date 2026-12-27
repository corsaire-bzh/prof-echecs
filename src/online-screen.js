// Écrans « Jouer à distance » : la liste de mes parties, et une partie en direct.
import { Chess } from 'chess.js';
import { ENDS, SPECIALS, STARTS, newName, readCode, showCode, shownName } from '../serveur/src/commun.js';
import { Board, pieceSvg } from './board.js';
import { VAL, frSan } from './coach.js';
import { Game, split } from './game.js';
import { Link, OnlineError, SERVER, cancelGame, createGame, joinGame, newToken, quitGame, readGame, resultText, summary } from './online.js';
import { store } from './store.js';
import { btn, coach, h, head, icon, sheet } from './ui.js';

const MAX = 12; // parties gardées sur le téléphone
const games = () => store.online.games;
const saveGames = (list) => { store.online = { ...store.online, games: list.slice(0, MAX) }; };
const patchGame = (code, data) => saveGames(games().map((g) => (g.code === code ? { ...g, ...data } : g)));
const dropGame = (code) => saveGames(games().filter((g) => g.code !== code));
const label = (g) => (g.refused ? 'L\'invitation n\'a pas été acceptée' : !g.foe ? `Invitation ${showCode(g.code)}, en attente de ton copain` : g.ask ? 'Veut jouer avec toi : réponds-lui' : g.wait ? 'Attend sa réponse' : g.over ? 'Partie finie' : g.mine ? 'À toi de jouer' : `${shownName(g.foe)} doit jouer`);

// Demande au serveur où en sont mes parties. Sans réseau, on garde ce qu'on sait.
async function refresh() {
  await Promise.all(games().filter((g) => !g.refused).map(async (g) => {
    try { patchGame(g.code, summary(await readGame(g.code, g.token))); }
    // L'invité dont l'appli était fermée doit apprendre qu'on ne l'a pas accepté.
    catch (e) { if (e.gone) { if (g.wait) patchGame(g.code, { refused: true, over: true, mine: false }); else dropGame(g.code); } }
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
  draw(); if (games().length) refresh().then(draw);
  return h('button', { class: 'row', onclick: () => go('friends') }, h('span', {}, 'Jouer à distance', small), em);
}

export function friendsScreen(root, _, go) {
  if (!SERVER) return go('', true);
  let color = 'r', busy = false, gone = false;
  const note = h('p', { class: 'soft', role: 'alert' }), list = h('div'), colors = h('div', { class: 'seg' });
  const field = (props) => h('input', { class: 'field', type: 'text', autocomplete: 'off', spellcheck: 'false', ...props });
  let me = store.online.name;
  const name = h('p', { class: 'pseudo', 'aria-live': 'polite' }), pick = btn('Au hasard', () => choose(newName(me)));
  const choose = (n) => { me = n; store.online = { ...store.online, name: n }; note.textContent = ''; drawName(); };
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
    list.replaceChildren(...(all.length ? [h('h2', {}, 'Mes parties'), h('div', { class: 'stack' }, all.map((g) => h('button', { class: 'row', onclick: () => go(`friend/${g.code}`) },
      h('span', {}, g.foe ? `Contre ${shownName(g.foe)}` : 'Partie créée', h('small', {}, label(g))), h('em', {}, g.ask ? 'Répondre' : g.mine ? 'Jouer' : 'Voir'))))] : []));
  };
  const run = async (work) => {
    if (busy) return;
    if (!me) { note.textContent = 'Choisis d\'abord ton pseudo.'; pick.focus(); return; }
    if (games().filter((g) => !g.over).length >= MAX) { note.textContent = `Tu as déjà ${MAX} parties en cours. Finis-en une d'abord.`; return; }
    busy = true; note.textContent = 'Connexion…';
    try { const g = await work(me); saveGames([g, ...games().filter((x) => x.code !== g.code).sort((a, b) => a.over - b.over)]); if (!gone) go(`friend/${g.code}`); }
    catch (e) { if (!(e instanceof OnlineError)) console.error(e); note.textContent = e instanceof OnlineError ? e.message : 'Quelque chose n\'a pas marché. Réessaie.'; }
    busy = false;
  };
  const create = () => run(async (me) => { const token = newToken(), r = await createGame(me, color, token); return { code: r.code, token, color: r.color, foe: null, count: 0, over: false, mine: false }; });
  // La même clé resservira si la réponse se perd : le serveur reconnaît alors le joueur.
  let attempt = {};
  const join = () => {
    const c = readCode(code.value);
    if (!c) { note.textContent = 'Le code a 8 lettres ou chiffres, comme ABCD-EFGH. Il n\'y a ni 0, ni O, ni 1, ni I, ni L.'; return; }
    const known = games().find((g) => g.code === c);
    if (known) { go(`friend/${c}`); return; }
    if (attempt.code !== c) attempt = { code: c, token: newToken() };
    run(async (me) => {
      try { return { code: c, token: attempt.token, ...summary(await joinGame(c, me, attempt.token)) }; }
      catch (e) { throw e.gone ? new OnlineError('Ce code ne marche pas. Il est peut-être mal recopié, déjà utilisé, ou vieux de plus de 24 heures.') : e; }
    });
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
  if (!SERVER || !mine) return go(SERVER ? 'friends' : '', true);
  if (mine.refused) { dropGame(code); root.append(head('À distance'), h('p', {}, REFUSED), btn('Mes parties', () => go('friends', true), 'go')); return; }
  let shown = '', orientation = null, linked = false, slow, note = '', leaving = false;
  const who = h('b'), status = h('span', { class: 'soft' }), took = h('div', { class: 'took' }), boardEl = h('div'), strip = h('div', { class: 'strip' }), prof = coach();
  const table = h('div', { hidden: true, style: 'display:contents' }, h('div', { class: 'who friend' }, who, status, took), boardEl, strip), wait = h('div');
  const menuBtn = h('button', { class: 'icon', 'aria-label': 'Menu', html: icon('menu'), onclick: () => menu() });
  root.append(head('À distance', menuBtn), wait, table, prof);
  const board = new Board(boardEl, (mv) => { note = ''; link.move(mv.from + mv.to + (mv.promotion || '')); draw(); });
  prof.say('Connexion à la partie…');

  const link = new Link({ code, token: mine.token,
    onState: (s, refused) => {
      patchGame(code, summary(s));
      note = refused === 'deja' ? 'Tu as déjà proposé la nulle. Joue d\'abord un coup.' : refused === 'illegal' ? 'Ce coup n\'est pas possible.' : refused ? note : '';
      if (s.result) record(s);
      draw();
    },
    // Une coupure d'une seconde ne mérite pas d'alerte.
    onLink: (ok) => { clearTimeout(slow); if (ok) { linked = true; if (link?.state) draw(); } else slow = setTimeout(() => { linked = false; draw(); }, 1500); },
    onGone: (elsewhere) => {
      clearTimeout(slow);
      if (leaving) return;
      if (elsewhere) { prof.say('Cette partie est ouverte sur un autre appareil.', { kind: 'warn', actions: [['Mes parties', () => go('friends', true)]] }); return; }
      const known = games().find((g) => g.code === code), s = link?.state;
      const why = (s ? !!s.foe && !s.ok && !s.host : known?.wait) ? REFUSED : s?.foe && !s.ok ? 'Ton copain est reparti avant ta réponse. Crée un nouveau code pour l\'inviter.' : 'Cette partie n\'existe plus. Une partie est effacée après 7 jours sans coup, une invitation après 24 heures.';
      dropGame(code); wait.replaceChildren(); board.set({ fen: board.fen || new Chess().fen(), orientation: orientation || 'w' }); prof.say(why, { kind: 'warn', actions: [['Mes parties', () => go('friends', true)]] }); menuBtn.hidden = true;
    } });

  // La partie finie rejoint « Mes progrès », pour pouvoir l'analyser.
  const recordId = (s) => `${code}-${s.n}`;
  function record(s) {
    if (s.moves.length < 2 || store.record(recordId(s))) return;
    const { win, text } = resultText(s);
    store.saveRecord({ ...new Game({ id: recordId(s), level: 'distance', color: s.color, moves: s.moves }).toJSON(), friend: s.foe, date: Date.now(), win, text });
  }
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
    const lines = [note, s.draw && `Tu as proposé la partie nulle : ${s.foe} doit répondre.`];
    if (link.pending) lines.push('J\'envoie ton coup…');
    else if (myTurn) lines.push(g.chess.isCheck() ? 'Échec ! Protège ton roi.' : 'À toi de jouer.');
    else lines.push(`${s.foe} doit jouer.`, !s.foeOnline && 'Tu peux fermer l\'appli : la partie t\'attendra 7 jours.');
    prof.say(lines.filter(Boolean));
  }
  function finish(s) {
    const { win, text } = resultText(s), asked = s.again === s.color;
    const actions = [asked || s.foeLeft ? null : [s.again ? 'Accepter la revanche' : 'Revanche', () => link.act('again')], s.moves.length > 1 && ['Analyser', () => go(`analysis/${recordId(s)}`)]].filter(Boolean);
    prof.say([text, s.foeLeft ? `${s.foe} a quitté la partie.` : asked ? `Revanche proposée : ${s.foe} doit répondre.` : s.again && `${s.foe} veut une revanche, couleurs inversées !`].filter(Boolean), { kind: win ? 'good' : '', actions });
  }
  // L'invité a entré le code : la partie ne commence qu'avec l'accord de celui qui a invité.
  function answer(s) {
    if (!linked) return prof.say('Pas de connexion. Je réessaie tout seul…', { kind: 'warn' });
    if (!s.host) return prof.say([`Partie trouvée ! ${s.foe} doit encore accepter de jouer avec toi.`, 'Dis-lui ton pseudo, pour qu\'il sache que c\'est toi. Tu peux fermer l\'appli : la partie restera dans ta liste.']);
    prof.say([`${s.foe} veut jouer. C'est bien ton copain ?`, 'Si tu ne connais pas ce pseudo, demande-lui le sien, ou refuse.'], { actions: [
      ['Accepter', () => { if (!link.act('accept')) prof.say('Pas de connexion : réessaie quand elle sera revenue.', { kind: 'warn' }); }], ['Refuser', refuse]] });
  }
  async function refuse() {
    leaving = true;
    try { await cancelGame(code, mine.token); } catch (e) { if (!e.gone) { leaving = false; prof.say([e.message, 'La demande n\'est pas encore refusée.'], { kind: 'warn', actions: [['Répondre', draw]] }); return; } }
    link.close(); dropGame(code); go('friends', true);
  }
  function askQuit() {
    const s = link.state, playing = s?.ok && !s.result;
    sheet('Quitter la partie ?', [['Rester', null, 'go'], ['Quitter', leaveGame]], [playing ? `Tu abandonnes, et ${s.foe} gagne.` : null, 'Elle disparaîtra de ta liste. Tu ne pourras plus y revenir, ni jouer la revanche.'].filter(Boolean));
  }
  async function leaveGame() {
    leaving = true; prof.say('Je préviens le serveur…');
    let last;
    try { last = await quitGame(code, mine.token); }
    catch (e) { leaving = false; prof.say([e.message, 'La partie reste dans ta liste : tu pourras la quitter plus tard.'], { kind: 'warn', actions: [['Continuer', draw]] }); return; }
    if (last?.result) record(last);
    link.close(); dropGame(code); go('friends', true);
  }
  function invite(s) {
    const text = `Viens jouer aux échecs avec moi ! Dans l'appli Prof d'échecs, touche « Jouer à distance » et entre le code ${showCode(code)} (valable 24 heures).`;
    if (!wait.children.length) {
      const copy = btn('Copier l\'invitation', async () => { try { await navigator.clipboard.writeText(text); copy.textContent = 'Copié !'; } catch { copy.textContent = 'Recopie le code à la main'; } setTimeout(() => { copy.textContent = 'Copier l\'invitation'; }, 2500); }, 'go');
      wait.append(h('p', { class: 'soft', style: 'margin-top:18px' }, 'Donne ce code à ton copain :'), h('div', { class: 'code' }, showCode(code)), h('div', { class: 'stack', style: 'margin-bottom:14px' }, copy, btn('Annuler l\'invitation', async () => {
        try { await cancelGame(code, mine.token); } catch (e) { if (e.gone) link.check(); else prof.say(e.message, { kind: 'warn' }); return; } // refusé : le copain vient sans doute d'arriver
        link.close(); dropGame(code); go('friends', true);
      })));
    }
    prof.say(linked ? [`Tu as les ${s.color === 'w' ? 'blancs' : 'noirs'}. Quand ton copain aura tapé le code, je te demanderai si c\'est bien lui.`, 'Il marche une seule fois, pendant 24 heures.'] : 'Pas de connexion. Je réessaie tout seul…', { kind: linked ? '' : 'warn' });
  }
  function menu() {
    const s = link.state, playing = s?.ok && !s.result;
    sheet('Partie', [
      s?.ok && ['Retourner l\'échiquier', () => { orientation = orientation === 'w' ? 'b' : 'w'; draw(); }],
      playing && !s.draw && ['Proposer la nulle', () => link.act('draw')],
      playing && ['Abandonner', () => sheet('Abandonner la partie ?', [['Continuer à jouer', null, 'go'], ['Abandonner', () => { if (!link.act('resign')) prof.say('Pas de connexion : réessaie quand elle sera revenue.', { kind: 'warn' }); }]], [`${s.foe} gagnera la partie.`])],
      s?.foe && (s.ok || !s.host) && ['Quitter la partie', askQuit],
      ['Mes parties', () => go('friends', true)], ['Fermer'],
    ].filter(Boolean));
  }
  return () => { clearTimeout(slow); link.close(); };
}
