// Écran du défi du jour.
import { Chess } from 'chess.js';
import { Board } from './board.js';
import { frSan, inWords, pieceName, reasons } from './coach.js';
import { KINDS, challengeOf, dayOf, isDone, record, resultsOf, streakOf } from './daily.js';
import { split } from './game.js';
import { store } from './store.js';
import { btn, coach, h, head, tool } from './ui.js';

const days = (n) => `${n} jour${n > 1 ? 's' : ''}`;
const score = (results) => `${results.filter(Boolean).length} sur ${KINDS.length}`;

// Ligne de l'accueil.
export function dailyRow(go) {
  const day = dayOf(), state = store.daily, results = resultsOf(state, day), done = isDone(state, day), streak = streakOf(state, day);
  const note = done ? `${score(results)} du premier coup. Reviens demain !` : results.length ? `Position ${results.length + 1} sur ${KINDS.length}` : `${KINDS.length} positions à trouver`;
  return h('button', { class: 'row i-etoile', onclick: () => go('daily') }, h('span', {}, 'Défi du jour', h('small', {}, note, streak ? `${done ? '' : '.'} Série : ${days(streak)}` : '')), h('em', {}, done ? 'Fait' : results.length ? 'Continuer' : 'Jouer'));
}

export function dailyScreen(root, _, go) {
  const day = dayOf(), puzzles = challengeOf(day);
  let leave = null;
  // Réponses données ici. Une écriture ratée est refaite à la réponse suivante, chaque réponse à sa place.
  const given = [];
  const keep = () => store.changeDaily((state) => {
    for (let i; (i = resultsOf(state, day).length) < KINDS.length && given[i] !== undefined;) state = record(state, day, given[i]);
    return state;
  });
  const show = (k, replay) => {
    leave?.(); leave = null; root.replaceChildren(); scrollTo(0, 0);
    if (k < puzzles.length) leave = puzzle(root, puzzles[k], k, { next: () => show(k + 1, replay), judge: (ok) => { if (!replay) { given[k] = ok; keep(); } } });
    else end();
  };
  const end = () => {
    if (!isDone(store.daily, day)) keep();
    const state = store.daily, results = resultsOf(state, day), streak = streakOf(state, day);
    if (!isDone(state, day)) {
      root.replaceChildren(head('Défi du jour'), h('p', {}, 'Tu es arrivé au bout ! Mais le téléphone n\'a pas réussi à noter toutes tes réponses.'), h('p', {}, 'Touche « Réessayer ». Si ça ne marche pas, demande à un adulte.'),
        h('div', { class: 'stack', style: 'margin-top:18px' }, btn('Réessayer', end, 'go'), btn('Accueil', () => go(''))));
      return;
    }
    root.replaceChildren(head('Défi du jour'), h('div', { class: 'big' }, `${results.filter(Boolean).length} / ${KINDS.length}`),
      h('p', {}, results.every(Boolean) ? 'Tout trouvé du premier coup, bravo !' : 'Défi terminé. Un nouveau t\'attend demain.'),
      h('p', { class: 'soft' }, `Série : ${days(streak)} d'affilée. Record : ${days(state.best)}.`),
      h('div', { class: 'stack' }, KINDS.map((x, i) => h('div', { class: 'row' }, h('span', {}, x.name), h('em', {}, results[i] ? 'Du premier coup' : 'À revoir')))),
      h('div', { class: 'stack', style: 'margin-top:18px' }, btn('Accueil', () => go(''), 'go'), btn('Rejouer pour m\'entraîner', () => show(0, true))));
  };
  show(resultsOf(store.daily, day).length, false);
  return () => leave?.();
}

// Une position. `judge(ok)` n'est appelé qu'une fois : à la réussite, ou dès la première erreur ou la solution demandée.
function puzzle(root, { kind, fen, last: before, line, color }, k, { next: onNext, judge }) {
  let run = 0, at = 0, last = before, solved = false, judged = false;
  const chess = new Chess(fen), el = h('div'), prof = coach();
  const mark = (ok) => { if (!judged) { judged = true; judge(ok); } };
  const hint = tool('hint', 'Aide', help), show = tool('best', 'Solution', solution), next = tool('next', k + 1 < KINDS.length ? 'Suivant' : 'Terminer', onNext, 'main');
  next.disabled = true;
  root.append(head(`Défi du jour : ${kind.name.toLowerCase()}`, h('span', { class: 'soft' }, `${k + 1} / ${KINDS.length}`)), el, h('div', { style: 'height:12px;flex:none' }), prof, h('div', { class: 'bar' }, hint, show, next));
  const board = new Board(el, move);
  const draw = (arrows = [], playable = true) => board.set({ fen: chess.fen(), orientation: color, last, arrows, movable: playable && !solved ? color : null });
  function help() {
    if (solved || chess.turn() !== color) return;
    const from = line[at].slice(0, 2);
    prof.say([kind.text, `Aide : c'est ${pieceName(chess.get(from).type)} en ${from} qui doit jouer.`]);
  }
  function solution() {
    if (solved || chess.turn() !== color) return;
    run++; mark(false); draw([line[at]]);
    prof.say([`${inWords(chess.fen(), line[at])}.`, 'Joue ce coup pour continuer.']);
  }
  function move(mv) {
    const id = ++run, from = chess.fen(), was = last, m = chess.move(mv);
    last = [m.from, m.to];
    if (chess.isCheckmate() || m.lan === line[at]) {
      if (at + 1 < line.length && !chess.isCheckmate()) return reply(id);
      solved = true; mark(true); draw();
      hint.disabled = show.disabled = true; next.disabled = false;
      return prof.say(['Oui, bien joué !', ...reasons(from, { pv: [m.lan], cp: 0, mate: null })], { kind: 'good' });
    }
    mark(false); draw([], false); prof.say(kind.retry, { kind: 'warn' });
    setTimeout(() => { if (id === run) { chess.undo(); last = was; draw(); } }, 900);
  }
  function reply(id) {
    draw([], false); prof.say('Oui, continue !', { kind: 'good' });
    setTimeout(() => {
      if (id !== run) return;
      const m = chess.move(split(line[at + 1])); at += 2; last = [m.from, m.to];
      draw(); prof.say(`${m.color === 'w' ? 'Les blancs' : 'Les noirs'} jouent ${frSan(m.san)}. Termine : échec et mat en un coup.`);
    }, 600);
  }
  draw(); prof.say([`Tu as les ${color === 'w' ? 'blancs' : 'noirs'}.`, kind.text]);
  return () => { run++; };
}
