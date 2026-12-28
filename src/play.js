import { Chess } from 'chess.js';
import { Cancelled } from './engine.js';
import { win } from './analysis.js';
import { Board, pieceSvg } from './board.js';
import { PHASES, VAL, describeError, frSan, hanging, inWords, phaseOf, pieceName, reasons, verdict } from './coach.js';
import { Game, explained, levelOf, opponentMove, split } from './game.js';
import { CHOICES, choiceOf, nextChoice, setMusic, withChoice } from './music.js';
import { suggestLevel } from './progress.js';
import { store } from './store.js';
import { coach, h, head, icon, sheet, tool } from './ui.js';

const pause = (ms) => new Promise((r) => setTimeout(r, ms));

export function playScreen(root, getEngine, go) {
  const game = new Game(store.game);
  const foe = game.color === 'w' ? 'b' : 'w', eyes = () => new Chess(game.seen);
  const told = [];
  let run = 0, orientation = game.color, phase = null, praise = null, busy = false;
  const status = h('span', { class: 'soft' }), took = h('div', { class: 'took' }), strip = h('div', { class: 'strip' }), prof = coach();
  const boardEl = h('div');
  const undo = tool('undo', 'Reculer', () => travel(() => game.back()));
  const redo = tool('redo', 'Avancer', () => travel(() => game.forward()));
  const hint = tool('hint', 'Indice', () => advise(false));
  const best = tool('best', 'Meilleur coup', () => advise(true), 'main');
  root.append(head(`${game.secret ? 'Dame cachée' : 'Niveau'} ${game.secret ? '·' : ''} ${levelOf(game.level).name}`.replace(/ +/g, ' '), h('button', { class: 'icon', 'aria-label': 'Menu', html: icon('menu'), onclick: menu })),
    h('div', { class: 'who' }, h('b', {}, 'Professeur'), status, took), boardEl, strip, prof, h('div', { class: 'bar' }, undo, redo, hint, best));
  const board = new Board(boardEl, (mv) => userMove(mv));

  const guard = (fn) => async (...a) => {
    const id = ++run;
    try { await fn(() => id !== run, ...a); } catch (e) {
      if (e instanceof Cancelled || id !== run) return;
      console.error(e); busy = false; draw();
      prof.say(['Le moteur s\'est arrêté.', 'Ta partie est sauvegardée.'], { kind: 'warn', actions: [['Réessayer', () => turn()]] });
    }
  };
  function draw(arrows = []) {
    const last = game.ply ? split(game.moves[game.ply - 1]) : null;
    board.set({ fen: game.seen, orientation, last: last && [last.from, last.to], movable: !busy && game.myTurn ? game.color : null, arrows });
    for (const [sq, el] of board.els) el.classList.toggle('secret', sq === game.mask[game.color]);
    status.textContent = game.result ? '' : busy ? 'réfléchit…' : 'attend ton coup';
    undo.disabled = game.backPly === null; redo.disabled = game.forwardPly === null;
    hint.disabled = best.disabled = busy || !game.myTurn;
    const count = { w: {}, b: {} }; let score = 0;
    for (const p of new Chess(game.view('w', true)).board().flat()) if (p && p.type !== 'k') { count[p.color][p.type] = (count[p.color][p.type] || 0) + 1; score += VAL[p.type] * (p.color === game.color ? 1 : -1); }
    const start = { q: 1, r: 2, b: 2, n: 2, p: 8 };
    took.innerHTML = Object.entries(start).map(([t, n]) => pieceSvg(foe, t).repeat(Math.max(0, n - (count[foe][t] || 0)))).join('') + (score ? `<span>${score > 0 ? '+' : '−'}${Math.abs(score)}</span>` : '');
    const names = new Game({ ...game.toJSON(), ply: game.moves.length }).sans;
    strip.replaceChildren(...names.flatMap((s, i) => [i % 2 ? null : h('i', {}, `${i / 2 + 1}.`),
      h('button', { class: i + 1 === game.ply ? 'on' : i >= game.ply ? 'off' : '', onclick: () => travel(() => game.jump(i + 1)) }, frSan(s))]).filter(Boolean));
    if (!names.length) strip.append(h('span', { class: 'soft' }, ' Tes coups s\'afficheront ici'));
    const on = strip.querySelector('.on');
    strip.scrollLeft = on ? on.offsetLeft - strip.clientWidth / 2 : 0;
  }
  const save = () => { store.game = game.toJSON(); };

  const turn = guard(async (stale) => {
    save();
    const r = game.result;
    if (r) {
      const end = explained(r.text);
      busy = false; draw();
      if (game.secret) {
        // Mode amusant : ni statistiques ni analyse.
        const left = game.mask[foe];
        prof.say([...lines(), end, left ? `Ma dame cachée était en ${left}. Tu l'avais devinée ?` : 'Une revanche ?'], { kind: r.win ? 'good' : '', actions: [['Rejouer', () => go('new')]] });
        return;
      }
      // Pas enregistrée : une nouvelle partie l'effacerait. On le dit, et on peut réessayer.
      if (!store.saveRecord({ ...game.toJSON(), date: Date.now(), moves: game.moves.slice(0, game.ply), win: r.win, text: r.text })) {
        prof.say([end, 'Mais le téléphone n\'a pas réussi à ranger cette partie dans « Mes progrès ».', 'Touche « Réessayer ». Si ça ne marche pas, demande à un adulte. Si tu rejoues tout de suite, elle sera perdue.'], { kind: 'warn', actions: [['Réessayer', () => turn()], ['Rejouer', () => go('new')]] });
        return;
      }
      const words = [end, end !== r.text ? '' : r.win ? 'Bravo ! Regardons ensemble ce que tu peux encore améliorer.' : 'Chaque partie apprend quelque chose. Regardons les moments importants.'].filter(Boolean); // le pat est déjà expliqué : pas de phrase en plus, pour laisser voir les boutons
      const next = suggestLevel(store.history);
      if (next.id !== game.level) words.push(`Pour ta prochaine partie, je te conseille le niveau ${levelOf(next.id).name}.`);
      prof.say(words, { kind: r.win ? 'good' : '', actions: game.ply > 1 ? [['Analyser', () => go(`analysis/${game.id}`)], ['Rejouer', () => go('new')]] : [['Rejouer', () => go('new')]] });
      return;
    }
    if (!game.myTurn) {
      busy = true; draw();
      if (!game.ply) prof.say('Je commence, j\'ai les blancs.');
      const pick = () => opponentMove(getEngine(), game.view(foe), levelOf(game.level), { reveals: (u) => game.reveals(u) });
      let [u] = await Promise.all([pick(), pause(500)]);
      if (stale()) return;
      const fen = game.seen;
      if (!legal(u)) {
        // Le professeur, trompé, voulait un coup interdit par ta dame cachée : il comprend et rejoue.
        told.push(`Tiens, mon coup est impossible… Ton pion ${game.expose(game.color)} est donc une dame ! Démasquée.`);
        u = await pick(); if (stale()) return;
      }
      game.play(split(u)); hear(); busy = false;
      return after(fen, u);
    }
    busy = false; draw(); talk([]);
  });
  const legal = (u) => game.chess.moves({ verbose: true }).some((m) => m.lan === u);
  // Mode « Dame cachée » : ce qui vient d'être découvert.
  function hear() {
    for (const { side, why, square } of game.news) told.push(side === foe
      ? { move: `Surprise ! Mon pion ${square} était une dame !`, check: `Surprise ! Mon pion ${square} était une dame, et elle te met en échec !`, taken: `Aïe, le pion que tu as pris en ${square} était ma dame cachée !` }[why]
      : { move: `Quoi ? Ton pion ${square} était une dame ! Je n'avais rien vu.`, check: `Échec ? Ton pion ${square} était donc une dame !`, taken: `Ce pion en ${square} était ta dame cachée ? Je l'ai prise sans le savoir !` }[why]);
  }
  const lines = () => told.splice(0);
  function after(fen, u) {
    save();
    if (game.result) return turn();
    draw();
    talk([`Je joue ${pieceName(eyes().get(u.slice(2, 4)).type).replace(/^t(on|a) /, (_, x) => (x === 'a' ? 'ma ' : 'mon '))} en ${u.slice(2, 4)}.`]);
  }
  // Mon tour : ce que le professeur dit avant que je joue.
  function talk(lines) {
    if (praise) { lines.unshift(praise.text); }
    if (game.secret && !game.ply) lines.push(`Ta dame secrète est en ${game.mask[game.color]} : pour moi, c'est un pion. Moi aussi, j'en cache une parmi mes pions… Méfie-toi !`);
    lines.unshift(...told.splice(0));
    const good = praise?.good; praise = null;
    if (game.chess.isCheck()) lines.push('Échec ! Tu dois protéger ton roi : bouge-le, bloque, ou prends la pièce qui l\'attaque.');
    else if (store.settings.help) {
      const t = hanging(game.seen, game.color).find((p) => p.gain >= 2);
      if (t) lines.push(`Attention, ${pieceName(t.type)} en ${t.square} peut être pris${'rq'.includes(t.type) ? 'e' : ''}.`);
    }
    const now = phaseOf(game.seen);
    if (now !== phase && !game.chess.isCheck()) lines.push(PHASES[now].tip);
    phase = now;
    prof.say(lines.length ? lines : 'À toi de jouer. Cherche les échecs, les prises, puis les menaces.', { kind: good ? 'good' : '' });
  }
  const userMove = guard(async (stale, mv) => {
    const fen = game.seen;
    if (!game.chess.moves({ verbose: true }).some((m) => m.from === mv.from && m.to === mv.to)) {
      // Autorisé en apparence, mais ma dame cachée l'interdit.
      const sq = game.expose(foe); save(); draw();
      prof.say([`Impossible, ton roi serait en échec : mon pion ${sq} est une dame !`, 'Tu l\'as démasquée. Joue autre chose.'], { kind: 'warn' });
      return;
    }
    const m = game.play(mv), u = m.from + m.to + (m.promotion || '');
    hear(); save();
    if (game.result || !store.settings.help || eyes().isGameOver()) return turn();
    busy = true; draw();
    const engine = getEngine();
    const a = await engine.search(fen, { movetime: 300 }); if (stale()) return;
    const b = await engine.search(game.seen, { movetime: 300 }); if (stale()) return;
    const loss = a.pv[0] === u ? 0 : win(a.cp) - (100 - win(b.cp));
    if (loss >= 18) {
      const { text } = describeError(fen, u, a, b, phaseOf(fen));
      busy = false; draw([b.pv[0]]);
      board.moves = [];
      prof.say(['Es-tu sûr de ce coup ?', text], { kind: 'warn', actions: [['Reprendre', () => travel(() => game.back())], ['Le garder', () => { prof.say('D\'accord, on continue.'); turn(); }]] });
      return;
    }
    praise = a.pv[0] === u ? { good: true, text: `Très bien joué ! ${reasons(fen, a)[0]}` } : loss < 3 ? { text: 'Bon coup.' } : loss >= 8 ? { text: `Il y avait mieux : ${frSan(new Chess(fen).move(split(a.pv[0])).san)}.` } : null;
    return turn();
  });
  function travel(fn) {
    run++; getEngine().cancel(); busy = false; praise = null; told.length = 0;
    if (fn() === false) return;
    phase = phaseOf(game.seen); turn();
  }
  const advise = guard(async (stale, full) => {
    const fen = game.seen;
    prof.say('Je réfléchis…'); status.textContent = 'réfléchit…';
    const r = await getEngine().search(fen, { movetime: 1000 }); if (stale()) return;
    game.hints++; save();
    status.textContent = 'attend ton coup';
    const from = r.pv[0].slice(0, 2);
    if (full) {
      draw([r.pv[0]]);
      prof.say([`${inWords(fen, r.pv[0])} (${frSan(eyes().move(split(r.pv[0])).san)}).`, reasons(fen, r).join(' '), verdict(r)]);
    } else {
      board.selected = from; board.paint();
      const m = eyes().move(split(r.pv[0]));
      const idea = m.san.includes('#') ? 'Il y a un échec et mat à trouver !' : m.captured ? 'Regarde ce qu\'elle peut prendre.' : m.san.includes('+') ? 'Cherche un échec.' : game.chess.isCheck() ? 'Elle peut parer l\'échec.' : phaseOf(fen) === 'ouverture' ? 'Pense au centre et au développement.' : 'Cherche la case où elle sera la plus utile.';
      prof.say([`La pièce à jouer est ${pieceName(m.piece)} en ${from}.`, idea]);
    }
  });
  function menu() {
    const s = store.settings;
    sheet('Partie', [
      ['Retourner l\'échiquier', () => { orientation = orientation === 'w' ? 'b' : 'w'; draw(); if (busy) board.moves = []; }],
      [`Aide du professeur : ${s.help ? 'oui' : 'non'}`, () => { store.changeSettings((now) => ({ ...now, help: !s.help })); }],
      [`Musique : ${CHOICES.find((c) => c.id === choiceOf(s)).name.toLowerCase()}`, () => { store.changeSettings((now) => withChoice(now, nextChoice(choiceOf(s)))); setMusic(store.settings); menu(); }],
      !game.result && ['Abandonner', () => { run++; getEngine().cancel(); game.resign(); turn(); }],
      ['Nouvelle partie', () => go('new')], ['Fermer'],
    ].filter(Boolean));
  }
  turn();
  return () => { run++; getEngine().cancel(); };
}
