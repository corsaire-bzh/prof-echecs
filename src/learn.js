// Leçons, analyse d'après-partie et moments à rejouer.
import { Chess } from 'chess.js';
import { KINDS, THEMES, analyse, rank, win } from './analysis.js';
import { Board } from './board.js';
import { PHASES, exchange, frSan, inWords } from './coach.js';
import { Cancelled } from './engine.js';
import { levelOf, split } from './game.js';
import { LESSONS, lessonOf } from './lessons.js';
import { gamesOf } from './progress.js';
import { LEARNED, SESSION, collect, dueNow, grade, keyOf, learned, miss, stepAt, stepKey } from './review.js';
import { store } from './store.js';
import { btn, coach, h, head, tool } from './ui.js';

const ignore = (e) => { if (!(e instanceof Cancelled)) throw e; };
export const LESSON_PHASES = { bases: 'Les bases', entrainement: 'Entraînement : les bons réflexes', ouverture: 'Ouverture : principes et pièges', blancs: 'Ouverture : avec les blancs', noirs: 'Ouverture : avec les noirs', milieu: 'Milieu de jeu : les combinaisons', plans: 'Milieu de jeu : les plans', finale: 'Finale', defis: 'Défis', beth: 'Série : Le Jeu de la dame', blancs2: 'Explorer : ouvertures avec les blancs', noirs2: 'Explorer : ouvertures avec les noirs' };
export const nextLesson = () => LESSONS.find((l) => !store.lessons.includes(l.id));
// « Étape 3 / 6 » si la leçon a été quittée en cours de route, sinon rien.
const resumeAt = (l, all = store.readSteps()) => Math.max(0, stepAt(l.steps, all[l.id]));
export const progressOf = (l) => { const i = resumeAt(l); return i ? `Étape ${i + 1} / ${l.steps.length}` : ''; };

export function lessonsScreen(root, _, go) {
  const done = store.lessons;
  root.append(head('Leçons'), h('p', { class: 'soft' }, `${done.length} leçon${done.length > 1 ? 's' : ''} sur ${LESSONS.length} terminée${done.length > 1 ? 's' : ''}. Suis-les dans l'ordre si tu débutes.`));
  for (const [id, name] of Object.entries(LESSON_PHASES)) root.append(h('h2', {}, name), h('div', { class: 'stack' }, LESSONS.filter((l) => l.phase === id)
    .map((l) => h('button', { class: 'row', onclick: () => go(`lesson/${l.id}`) }, h('span', {}, l.title, progressOf(l) && h('small', {}, progressOf(l))), done.includes(l.id) ? h('em', {}, 'Terminée') : progressOf(l) ? h('em', {}, 'Reprendre') : ''))));
}

export function lessonScreen(root, getEngine, go, id) {
  const lesson = lessonOf(id);
  if (!lesson) return go('');
  // Étapes illisibles : la leçon s'ouvre au début, et l'étape enregistrée ne change que si on la dépasse.
  const told = new Set(), known = store.readSteps(null);
  return player(root, getEngine, { title: lesson.title, steps: lesson.steps, start: resumeAt(lesson, known || {}),
    onStep: (i, step) => {
      const now = known || store.readSteps(null);
      if (now && (known || i > resumeAt(lesson, now))) store.saveStep(id, i ? { i, key: stepKey(step) } : null);
    },
    onResult: (ok, step) => {
      if (ok) return null;
      store.changeReviews((list) => miss(list, id, step));
      if (told.has(step)) return null;
      told.add(step);
      return 'Je te reproposerai cet exercice demain dans « Revois tes erreurs ».';
    },
    onEnd: function end(prof) {
      // Pas enregistrée (mémoire pleine, par exemple) : l'étape reste, pour ne pas refaire toute la leçon.
      if (!store.finishLesson(id)) {
        prof.say(['Bravo, tu es arrivé au bout ! Mais le téléphone n\'a pas réussi à noter que la leçon est finie.', 'Touche « Réessayer ». Si ça ne marche pas, demande à un adulte. Tu pourras reprendre ici la prochaine fois.'], { kind: 'warn', actions: [['Réessayer', () => end(prof)], ['Toutes les leçons', () => go('lessons', true)]] });
        return;
      }
      store.saveStep(id, null);
      const n = nextLesson();
      prof.say('Leçon terminée, bravo !', { kind: 'good', actions: [n && [`Suivante : ${n.title}`, () => go(`lesson/${n.id}`, true)], ['Toutes les leçons', () => go('lessons', true)]].filter(Boolean) });
    } });
}

// Fait jouer une suite d'étapes de leçon. `onResult(ok, step)` est appelé à chaque erreur et à chaque réussite, `onHelp(step)` à chaque aide ; la phrase renvoyée est ajoutée à ce que dit le professeur.
// `free` : on peut passer à la suite sans avoir trouvé.
function player(root, getEngine, { title, steps, start = 0, counter = (i) => `${i + 1} / ${steps.length}`, intro = null, nextText = 'Suite', free = false, onStep = null, onResult = null, onHelp = null, onEnd }) {
  let i = 0, at = 0, run = 0, chess, step, last = null, solved = false;
  const el = h('div'), prof = coach(), count = h('span', { class: 'soft' });
  const again = tool('again', 'Recommencer', () => load(i)), hint = tool('hint', 'Aide', help), next = tool('next', nextText, forward, 'main');
  root.append(head(title, count), el, h('div', { style: 'height:12px;flex:none' }), prof, h('div', { class: 'bar' }, again, hint, next));
  const board = new Board(el, move);
  const active = () => step.answer || step.goal || step.line;
  const me = () => (step.line ? step.orientation : step.fen.split(' ')[1]);
  function draw(arrows = [], playable = true) {
    board.set({ fen: chess.fen(), orientation: step.orientation || 'w', last, arrows, movable: playable && !solved && active() ? me() : null });
  }
  function load(k) {
    run++; getEngine().cancel();
    i = k; step = steps[i]; onStep?.(i, step); chess = new Chess(step.fen); last = step.last || null; at = 0;
    solved = !active();
    count.textContent = counter(i);
    draw(step.arrows); prof.say([intro, step.text].filter(Boolean)); buttons();
    if (step.line) reply();
  }
  // Étape `line` : joue les coups adverses jusqu'au prochain coup de l'élève.
  function reply() {
    const id = run;
    if (at >= step.line.length) return win_(step.done);
    if (step.line[at].mine) return draw();
    draw([], false);
    setTimeout(() => {
      if (id !== run) return;
      const m = chess.move(split(step.line[at++].move)); last = [m.from, m.to];
      if (at > 1) prof.say(`${m.color === 'w' ? 'Les blancs' : 'Les noirs'} jouent ${frSan(m.san)}. À toi.`);
      reply();
    }, 500);
  }
  function buttons() { next.disabled = !solved && !free; hint.disabled = again.disabled = !active(); }
  function forward() {
    if (i + 1 < steps.length) return load(i + 1);
    next.disabled = true;
    onEnd(prof);
  }
  function win_(text) { solved = true; draw(); buttons(); prof.say([text, onResult?.(true, step)].filter(Boolean), { kind: 'good' }); }
  async function move(mv) {
    const id = ++run;
    const before = last, m = chess.move(mv); last = [m.from, m.to];
    if (step.line && step.line[at].move === m.lan) { at++; return reply(); }
    if (step.answer || step.line) {
      if (step.answer?.includes(m.lan)) return win_(step.done);
      draw([], false); prof.say(['Ce n\'est pas le coup cherché, réessaie.', step.hint || step.line?.[at].hint, onResult?.(false, step)].filter(Boolean), { kind: 'warn' });
      setTimeout(() => { if (id === run) { chess.undo(); last = before; draw(); } }, 900);
      return;
    }
    if (chess.isCheckmate() || (step.goal === 'promote' && m.promotion && !exchange(chess, m.to))) return win_(step.done);
    if (lost()) return;
    draw([], false);
    try {
      const r = await getEngine().search(chess.fen(), { movetime: 350 }); if (id !== run) return;
      const o = chess.move(split(r.move)); last = [o.from, o.to];
      if (!lost()) { draw(); prof.say(chess.isCheck() ? 'Échec : protège ton roi.' : 'Continue. Touche « Aide » si tu hésites.'); }
    } catch (e) { ignore(e); }
  }
  function lost() {
    const mine = chess.board().flat().filter((p) => p && p.color === me()).map((p) => p.type);
    const heavy = mine.some((t) => 'pqr'.includes(t)) || mine.filter((t) => t === 'b').length > 1;
    if (!chess.isDraw() && !(step.goal === 'promote' && !/[PQ]/.test(chess.fen().split(' ')[0])) && heavy) return false;
    draw([], false);
    prof.say([chess.isStalemate() ? 'Pat : le roi noir n\'a plus aucun coup, la partie est nulle. Laisse-lui toujours une case.' : 'Le gain a disparu. Recommence, tu vas y arriver.', onResult?.(false, step)].filter(Boolean), { kind: 'warn', actions: [['Recommencer', () => load(i)]] });
    return true;
  }
  async function help() {
    if (solved) return;
    if (step.answer) { prof.say([step.text, `Aide : ${step.hint}`, onHelp?.(step)].filter(Boolean)); return draw([step.answer[0]]); }
    if (chess.turn() !== me()) return;
    if (step.line) { prof.say([`Aide : ${step.line[at].hint}`, onHelp?.(step)].filter(Boolean)); return draw([step.line[at].move]); }
    const id = ++run;
    try {
      const r = await getEngine().search(chess.fen(), { movetime: 600 }); if (id !== run) return;
      draw([r.move]); prof.say([`${inWords(chess.fen(), r.move)}.`, step.hint || '', onHelp?.(step)].filter(Boolean));
    } catch (e) { ignore(e); }
  }
  load(start);
  if (start) prof.append(h('div', { class: 'stack' }, btn('Recommencer la leçon au début', () => load(0))));
  return () => { run++; getEngine().cancel(); };
}

const date = (d) => new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
const outcome = (r) => (r.win === null ? 'Nulle' : r.win ? 'Victoire' : 'Défaite');

export function progressScreen(root, _, go) {
  const all = gamesOf(store.history), done = all.map((g) => g.analysed).filter(Boolean);
  root.append(head('Mes progrès'));
  if (!all.length) return void root.append(h('p', {}, 'Termine une partie : elle apparaîtra ici, avec les erreurs que tu fais le plus souvent.'), btn('Nouvelle partie', () => go('new'), 'go'));
  const themes = rank(done.slice(0, 20).flatMap((r) => r.analysis.moments)).filter((t) => THEMES[t.theme]);
  root.append(h('h2', {}, 'Tes erreurs fréquentes'));
  root.append(themes.length ? h('div', { class: 'stack' }, themes.slice(0, 4).map((t) => h('button', { class: 'row', onclick: () => go(`lesson/${THEMES[t.theme].lesson}`) },
    h('span', {}, THEMES[t.theme].name, h('small', {}, `${t.count} fois. ${THEMES[t.theme].advice}`)), h('em', {}, 'Leçon')))) : h('p', { class: 'soft' }, 'Analyse une partie pour les découvrir.'));
  root.append(h('h2', {}, 'Tes parties'), h('div', { class: 'stack' }, all.map(({ last: r, tries }) => h('button', { class: 'row', disabled: r.moves.length < 2, onclick: () => go(`analysis/${r.id}`) },
    h('span', {}, `${outcome(r)}, ${Math.ceil(r.moves.length / 2)} coup${r.moves.length > 2 ? 's' : ''}`, h('small', {}, `${date(r.date)}, ${r.friend ? `contre ${r.friend}` : `niveau ${levelOf(r.level).name}`}${tries > 1 ? `, reprise ${tries - 1} fois` : ''}`)), h('em', {}, r.analysis ? `${r.analysis.accuracy} %` : 'Analyser')))));
}

export function analysisScreen(root, getEngine, go, id) {
  const rec = store.record(id);
  if (!rec) return go('');
  let left = false;
  const body = h('div');
  root.append(head('Analyse de la partie'), body);
  const show = (a) => {
    const kinds = Object.keys(KINDS).map((k) => [KINDS[k], a.moments.filter((m) => m.kind === k).length]);
    body.replaceChildren(h('p', { class: 'soft' }, `${outcome(rec)}. ${rec.text}`), h('div', { class: 'big' }, `${a.accuracy} %`), h('p', {}, 'de précision : 100 % veut dire que tu as joué comme le moteur.'),
      h('p', { class: 'soft' }, kinds.map(([n, c]) => `${n}${c > 1 ? 's' : ''} : ${c}`).join(', '), rec.takebacks ? `. Retours en arrière : ${rec.takebacks}` : '', rec.hints ? `. Aides : ${rec.hints}` : ''),
      h('h2', {}, 'Par phase'), h('div', { class: 'stats' }, Object.entries(a.phases).filter(([k]) => PHASES[k]).map(([k, p]) => h('div', { class: 'stat' }, h('small', {}, PHASES[k].name), h('b', {}, p.moves ? `${p.accuracy} %` : '–'), h('small', {}, p.moves ? `${p.errors} erreur${p.errors > 1 ? 's' : ''}` : 'Non jouée')))),
      h('h2', {}, 'Mes conseils'), h('div', { class: 'stack' }, a.advice.map((x) => h('button', { class: 'row', disabled: !x.lesson, style: 'opacity:1', onclick: () => go(`lesson/${x.lesson}`) }, h('span', {}, x.text), x.lesson ? h('em', {}, 'Leçon') : ''))));
    if (a.moments.length) body.append(h('h2', {}, 'Moments à rejouer'), h('div', { class: 'stack' }, a.moments.map((m, k) => h('button', { class: 'row', onclick: () => go(`moment/${id}/${k}`) },
      h('span', {}, h('b', { class: `tag ${m.kind}` }, `${KINDS[m.kind] || 'Coup à revoir'}, coup ${Math.floor(m.ply / 2) + 1}`), h('small', {}, m.text)), h('em', {}, 'Rejouer')))));
  };
  if (rec.analysis) return show(rec.analysis);
  const bar = h('progress', { max: 1, value: 0 });
  const start = () => {
    body.replaceChildren(h('p', {}, 'Je relis toute la partie coup par coup…'), bar);
    analyse(rec, getEngine(), { onProgress: (v) => { bar.value = v; } }).then((analysis) => {
      if (left) return;
      store.saveRecord({ ...rec, analysis }); show(analysis);
    }).catch((e) => { if (left || e instanceof Cancelled) return; console.error(e); body.replaceChildren(h('p', {}, 'L\'analyse s\'est arrêtée.'), btn('Réessayer', start, 'go')); });
  };
  start();
  return () => { left = true; getEngine().cancel(); };
}

export function momentScreen(root, getEngine, go, id, k) {
  const rec = store.record(id), list = rec?.analysis?.moments, m = list?.[+k];
  if (!m) return go('');
  return exercise(root, getEngine, { m, color: rec.color, title: `${KINDS[m.kind] || 'Coup à revoir'}, coup ${Math.floor(m.ply / 2) + 1}`, count: `${+k + 1} / ${list.length}`,
    intro: [`Dans la partie, tu as joué ${m.playedSan}. ${m.text}`, 'Trouve un meilleur coup.'], last: +k + 1 === list.length,
    next: () => (+k + 1 < list.length ? go(`moment/${id}/${+k + 1}`, true) : history.back()) });
}

// L'étape de leçon d'une révision. Absente si la leçon a changé : l'exercice n'est alors plus proposé.
const stepOf = (x) => lessonOf(x.lesson)?.steps.find((s) => stepKey(s) === x.step);
const playable = (list) => list.filter((x) => !x.lesson || stepOf(x));
export const reviewsDue = () => { const list = playable(collect(store.reviews, store.history)); return { due: dueNow(list).length, learned: learned(list), total: list.length }; };

export function reviewScreen(root, getEngine, go) {
  store.changeReviews((list) => collect(list, store.history));
  const session = dueNow(playable(store.reviews)).slice(0, SESSION);
  let k = 0, found = 0, leave = null;
  const show = () => {
    leave?.(); leave = null; root.replaceChildren();
    if (k >= session.length) return end();
    const x = session[k], { m, color, date: when, wins } = x, title = 'Revois tes erreurs', count = `${k + 1} / ${session.length}`, final = k + 1 === session.length;
    const next = () => { k++; show(); };
    const result = (ok) => {
      store.changeReviews((list) => grade(list, keyOf(x), ok));
      if (!ok) return 'Je te la reproposerai demain.';
      found++;
      return wins + 1 >= LEARNED ? 'Trois fois réussie : cette erreur est corrigée !' : `Réussie ${wins + 1} fois sur ${LEARNED}. Elle reviendra dans quelques jours.`;
    };
    if (x.lesson) {
      // Seul le premier essai compte, et demander l'aide vaut une erreur, comme pour les positions de parties.
      let judged = false;
      const once = (ok) => { if (judged) return null; judged = true; return result(ok); };
      leave = player(root, getEngine, { title, steps: [stepOf(x)], counter: () => count, free: true, nextText: final ? 'Terminer' : 'Suivant',
        intro: `Exercice manqué dans la leçon « ${lessonOf(x.lesson).title} ».`, onResult: once, onHelp: () => once(false), onEnd: next });
      return;
    }
    leave = exercise(root, getEngine, { m, color, title, count, tolerance: 8, last: final, next, result,
      intro: [`Dans ta partie du ${date(when)}, tu t'es trompé ici.`, 'Tu as les ' + (color === 'w' ? 'blancs' : 'noirs') + '. Trouve un meilleur coup !'] });
  };
  const end = () => {
    const { due, learned: fixed, total } = reviewsDue();
    root.append(head('Revois tes erreurs'), session.length
      ? h('div', {}, h('div', { class: 'big' }, `${found} / ${session.length}`), h('p', {}, found === session.length ? 'Toutes trouvées du premier coup, bravo !' : 'Celles que tu n\'as pas trouvées du premier coup reviendront demain. C\'est comme ça qu\'on progresse.'))
      : h('p', {}, total ? 'Rien à revoir aujourd\'hui. Joue une partie, ou reviens demain.' : 'Tes exercices de leçon manqués et les erreurs de tes parties analysées apparaîtront ici.'),
    total ? h('p', { class: 'soft' }, `Erreurs corrigées : ${fixed} sur ${total}.`) : '',
    h('div', { class: 'stack' }, due ? btn(`Continuer (${due})`, () => { leave?.(); root.replaceChildren(); leave = reviewScreen(root, getEngine, go); }, 'go') : '', btn('Accueil', () => go(''), due ? '' : 'go')));
  };
  show();
  return () => leave?.();
}

// Une position à rejouer. `result(ok)` n'est appelé qu'une fois : au premier essai, ou si la solution est demandée.
function exercise(root, getEngine, { m, color, title, count, intro, last: final, next: onNext, tolerance = 5, result = null }) {
  let run = 0;
  const el = h('div'), prof = coach();
  const judge = (ok) => { if (!result) return []; const line = result(ok); result = null; return [line]; };
  const next = tool('next', final ? 'Terminer' : 'Suivant', onNext, 'main');
  root.append(head(title, h('span', { class: 'soft' }, count)), el, h('div', { style: 'height:12px;flex:none' }), prof,
    h('div', { class: 'bar' }, tool('undo', 'Mon erreur', mistake), tool('hint', 'Solution', solution), next));
  const board = new Board(el, move);
  const draw = (arrows = [], fen = m.fen, last = null) => board.set({ fen, orientation: color, arrows, last, movable: fen === m.fen ? color : null });
  function mistake() { run++; draw([m.played]); prof.say([`Tu as joué ${m.playedSan}.`, m.text], { kind: 'warn' }); }
  function solution() { run++; draw([m.best]); prof.say([`${inWords(m.fen, m.best)} (${m.bestSan}).`, m.why.join(' '), ...judge(false)]); }
  async function move(mv) {
    const id = ++run, c = new Chess(m.fen), x = c.move(mv);
    draw([], c.fen(), [x.from, x.to]);
    try {
      let ok = x.lan === m.best || c.isCheckmate();
      if (!ok && x.lan !== m.played && !c.isDraw()) {
        prof.say('Je vérifie…');
        const a = await getEngine().search(m.fen, { movetime: 500 }), b = await getEngine().search(c.fen(), { movetime: 500 });
        ok = win(a.cp) - (100 - win(b.cp)) < tolerance;
      }
      if (id !== run) return;
      const note = judge(ok);
      if (ok) return prof.say([...(x.lan === m.best ? ['Oui, c\'est le meilleur coup !', m.why.join(' ')] : [`${frSan(x.san)} est un bon coup aussi. Le moteur préférait ${m.bestSan}.`]), ...note], { kind: 'good' });
      prof.say([...(x.lan === m.played ? ['C\'est le coup de la partie.', m.text] : ['Pas encore. Cherche les échecs, les prises, puis les menaces.']), ...note], { kind: 'warn' });
      setTimeout(() => { if (id === run) draw(); }, 900);
    } catch (e) { ignore(e); }
  }
  draw(); prof.say(intro);
  return () => { run++; getEngine().cancel(); };
}
