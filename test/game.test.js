import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import { Game, levelOf, opponentMove, split, explained } from '../src/game.js';
import { nodeEngine } from './node-engine.js';
const g = (s, o = {}) => new Game({ moves: s.split(' '), ...o });

test('recule de plusieurs coups, avance, puis efface la suite si on joue autre chose', () => {
  const x = g('e2e4 e7e5 g1f3 b8c6 f1c4 f8c5');
  assert.ok(x.back()); assert.equal(x.ply, 4); assert.ok(x.back()); assert.ok(x.back()); assert.equal(x.ply, 0);
  assert.equal(x.back(), false); assert.equal(x.takebacks, 3);
  assert.ok(x.forward()); assert.equal(x.ply, 2); assert.equal(x.moves.length, 6);
  x.play({ from: 'd2', to: 'd4' }); assert.deepEqual(x.moves, ['e2e4', 'e7e5', 'd2d4']); assert.equal(x.forward(), false);
});
test('avec les noirs, on revient toujours sur son propre tour', () => {
  const x = g('e2e4 e7e5 g1f3 b8c6 f1c4', { color: 'b' });
  x.back(); assert.equal(x.ply, 3); x.back(); assert.equal(x.ply, 1); assert.equal(x.back(), false);
  x.jump(4); assert.equal(x.ply, 3); x.jump(0); assert.equal(x.ply, 1); assert.ok(x.myTurn);
});
test('reprendre après un mat garde l\'ancienne partie (nouvel id)', () => {
  const x = g('f2f3 e7e5 g2g4 d8h4', { id: 'a' });
  assert.equal(x.result.win, false); x.back(); assert.notEqual(x.id, 'a'); assert.equal(x.result, null); assert.ok(x.myTurn);
});
test('abandon annulable, sauvegarde complète', () => {
  const x = g('e2e4 e7e5'); x.resign(); assert.equal(x.result.win, false);
  const y = new Game(JSON.parse(JSON.stringify(x))); assert.equal(y.result.win, false); y.back(); assert.equal(y.ply, 2); assert.ok(y.myTurn);
});
test('règles : roque, prise en passant, promotion, pat, répétition', () => {
  assert.equal(g('e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 e1g1').chess.get('g1').type, 'k');
  assert.equal(g('e2e4 a7a6 e4e5 d7d5 e5d6').chess.get('d5'), undefined);
  assert.equal(g('a2a4 b7b5 a4b5 a7a6 b5a6 c8b7 a6b7 h7h6 b7a8n').chess.get('a8').type, 'n');
  assert.match(g('g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1 f6g8').result.text, /trois fois/);
  assert.match(g('e2e3 a7a5 d1h5 a8a6 h5a5 h7h5 h2h4 a6h6 a5c7 f7f6 c7d7 e8f7 d7b7 d8d3 b7b8 d3h7 b8c8 f7g6 c8e6').result.text, /Pat/);
});
test('pat : expliqué au joueur, avec le roi seul ou d\'autres pièces bloquées ; les autres fins gardent leur texte', () => {
  const end = (fen) => { const x = g('e2e4'); x.chess.load(fen); return x.result.text; }, why = 'Pat : partie nulle. Le roi n\'est pas en échec, mais son camp n\'a plus aucun coup possible.';
  for (const fen of ['7k/5Q2/6K1/8/8/8/8/8 b - - 0 1', '8/8/8/p7/P7/6k1/5q2/7K w - - 0 1']) { assert.equal(end(fen), 'Pat : partie nulle.', 'texte court dans l\'historique'); assert.equal(explained(end(fen)), why); }
  for (const t of [end('7k/8/6K1/8/8/8/8/8 b - - 0 1'), end('7k/8/6K1/8/8/8/8/R7 b - - 100 90'), end('7k/6Q1/6K1/8/8/8/8/8 b - - 0 1'), g('g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1 f6g8').result.text]) { assert.match(t, /^(Nulle : (plus assez|50 coups|la même)|Échec et mat)/); assert.equal(explained(t), t); }
});
test('chaque niveau joue des coups légaux ; annuler interrompt la recherche', async () => {
  const e = nodeEngine();
  try {
    for (const id of ['premiers', 'debutant', 'facile', 'moyen', 'prof']) {
      const c = new Chess();
      for (let i = 0; i < 3; i++) c.move(split(await opponentMove(e, c.fen(), levelOf(id))));
    }
    const p = e.search(new Chess().fen(), { movetime: 20000 });
    const t = Date.now(); setTimeout(() => e.cancel(), 200);
    await assert.rejects(p); assert.ok(Date.now() - t < 3000);
    assert.equal((await e.search('6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1', { movetime: 200 })).move, 'a1a8');
  } finally { e.close(); }
});
