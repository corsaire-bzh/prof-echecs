import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import { Game, levelOf, opponentMove, split } from '../src/game.js';
import { nodeEngine } from './node-engine.js';
const g = (moves, o = {}) => new Game({ secret: { w: 'd', b: 'g' }, moves: moves ? moves.split(' ') : [], ...o });

test('chacun ne voit qu\'un pion chez l\'autre', () => {
  const x = g('');
  assert.equal(x.view('w').split(' ')[0], 'rnbqkbnr/pppppppp/8/8/8/8/PPPQPPPP/RNBQKBNR');
  assert.equal(x.view('b').split(' ')[0], 'rnbqkbnr/ppppppqp/8/8/8/8/PPPPPPPP/RNBQKBNR');
});
test('un coup de pion garde le secret, un coup de dame le dévoile, reculer le rétablit', () => {
  const x = g('d2d4'); assert.equal(x.mask.w, 'd4');
  x.play({ from: 'g7', to: 'g6' }); assert.equal(x.mask.b, 'g6'); assert.equal(x.sans[1], 'g6', 'la notation ne trahit pas la dame adverse');
  x.play({ from: 'd4', to: 'b4' }); assert.equal(x.mask.w, null); assert.deepEqual(x.news.map((n) => n.why), ['move']);
  x.back(); assert.equal(x.mask.w, 'd4'); assert.equal(new Game(JSON.parse(JSON.stringify(x))).mask.b, 'g6');
});
test('prise de la dame cachée, échec dévoilé', () => {
  const x = g('d2d4 e7e5 h2h3 e5d4'); assert.equal(x.mask.w, null); assert.deepEqual(x.news[0], { side: 'w', why: 'taken', square: 'd4' });
  const z = g('e2e4 e7e5 f2f4 e5f4 a2a3', { secret: { w: 'a', b: 'e' }, color: 'b' }); assert.equal(z.mask.b, 'f4');
  const k = g('e2e4 d7d6 e4e5 d6e5', { secret: { w: 'h', b: 'd' } }); assert.equal(k.mask.b, null); assert.deepEqual(k.news.map((n) => n.why), ['check']);
});
test('coup impossible : la dame est démasquée et le reste après sauvegarde', () => {
  const x = g('d2d4'); x.expose('w'); assert.equal(x.mask.w, null);
  const y = new Game(JSON.parse(JSON.stringify(x))); assert.equal(y.mask.w, null); y.goTo(0); assert.equal(y.mask.w, 'd2');
  y.play({ from: 'e2', to: 'e4' }); assert.equal(y.mask.w, 'd2', 'autre suite : le secret tient toujours');
});
test('30 parties au hasard : les vues restent cohérentes', () => {
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, why = {};
  for (let n = 0; n < 30; n++) {
    const x = new Game({ color: 'wb'[n % 2], secret: { w: 'abcdefgh'[n % 8], b: 'abcdefgh'[(n * 3 + 1) % 8] } });
    for (let i = 0; i < 70 && !x.result; i++) {
      const s = x.chess.turn(), v = new Chess(x.view(s)), seen = new Set(v.moves({ verbose: true }).map((m) => m.lan)), real = x.chess.moves({ verbose: true });
      for (const m of real) assert.ok(seen.has(m.lan), `${m.lan} absent de la vue ${v.fen()}`);
      if (seen.size > real.length) why.blocked = (why.blocked || 0) + 1;
      x.play(split(real[Math.floor(rnd() * real.length)].lan));
      for (const e of x.news) why[e.why] = (why[e.why] || 0) + 1;
    }
    const y = new Game(JSON.parse(JSON.stringify(x))); assert.deepEqual([y.mask, y.sans, y.fen], [x.mask, x.sans, x.fen]);
  }
  for (const k of ['move', 'blocked']) assert.ok(why[k] > 0, `${k} jamais rencontré : ${JSON.stringify(why)}`);
});
test('le professeur ne dévoile pas sa dame sans raison', async () => {
  const e = nodeEngine(); let early = 0, n = 0;
  try {
    for (const id of ['premiers', 'facile', 'moyen']) for (const b of 'bdf') {
      const x = new Game({ secret: { w: 'h', b }, moves: ['h2h3'] }); n++;
      x.play(split(await opponentMove(e, x.view('b'), levelOf(id), { reveals: (u) => x.reveals(u) }))); if (!x.mask.b) early++;
    }
  } finally { e.close(); }
  assert.equal(early, 0, `${early} sur ${n}`);
});
test('le professeur, trompé, trouve toujours un coup', async () => {
  const e = nodeEngine();
  try {
    for (const id of ['premiers', 'moyen']) {
      const x = new Game({ secret: { w: 'e', b: 'c' }, level: id });
      for (let i = 0; i < 24 && !x.result; i++) {
        const s = x.chess.turn(), ok = (u) => x.chess.moves({ verbose: true }).some((m) => m.lan === u);
        let u = await opponentMove(e, x.view(s), levelOf(id), { reveals: (u) => x.reveals(u) }); if (!ok(u)) { x.expose(s === 'w' ? 'b' : 'w'); u = await opponentMove(e, x.view(s), levelOf(id)); }
        assert.ok(ok(u)); x.play(split(u));
      }
    }
  } finally { e.close(); }
});
