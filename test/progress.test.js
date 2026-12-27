import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/game.js';
import { gamesOf, suggestLevel } from '../src/progress.js';

let t = 0;
const rec = (o = {}) => ({ id: `r${++t}`, date: t, level: 'facile', color: 'w', moves: `m${t} a b c d e f g`.split(' '), win: false, hints: 0, takebacks: 0, ...o });

test('les reprises d\'une même partie ne font qu\'une ligne', () => {
  const m = 'a b c d e f g h'.split(' ');
  const old = [rec({ moves: m, takebacks: 1 }), rec({ moves: [...m.slice(0, 6), 'x', 'y'], takebacks: 3, analysis: { moments: [] } }), rec({ moves: [...m.slice(0, 6), 'x', 'z'], takebacks: 4 }), rec({ moves: m })];
  const g = gamesOf(old);
  assert.deepEqual(g.map((x) => x.tries), [1, 3]); assert.equal(g[1].last, old[2]); assert.equal(g[1].analysed, old[1]);
});
test('une reprise après un mat garde la même série', () => {
  const x = new Game({ id: 'a', moves: 'f2f3 e7e5 g2g4 d8h4'.split(' ') });
  x.back(); assert.notEqual(x.id, 'a'); assert.equal(x.series, 'a');
  const y = new Game(JSON.parse(JSON.stringify(x))); assert.equal(y.series, 'a');
  assert.equal(gamesOf([rec({ id: 'a' }), rec({ id: 'b', series: 'a' }), rec({ id: 'c', series: 'a' }), rec({ id: 'd' })]).length, 2);
});
test('niveau conseillé', () => {
  const many = (n, o) => Array.from({ length: n }, () => rec(o));
  assert.equal(suggestLevel([]).id, 'premiers');
  assert.equal(suggestLevel(many(2)).id, 'facile');
  assert.equal(suggestLevel(many(3)).id, 'debutant');
  assert.equal(suggestLevel(many(6)).id, 'premiers');
  assert.equal(suggestLevel(many(6, { win: true, hints: 20 })).id, 'premiers', 'gagner avec beaucoup d\'aide ne compte pas');
  assert.equal(suggestLevel([...many(4), ...many(2, { win: true })]).id, 'moyen');
  assert.equal(suggestLevel([...many(6), rec({ level: 'premiers' })]).id, 'premiers');
  assert.equal(suggestLevel(many(3, { level: 'premiers', win: true })).id, 'debutant');
  assert.equal(suggestLevel(many(3, { level: 'prof', win: true })).id, 'prof');
});
test('une partie contre un copain ne change pas le niveau conseillé', () => {
  const friend = { id: 'f', date: 9, level: 'distance', color: 'w', moves: ['e2e4', 'e7e5'], win: true, friend: 'Tom', hints: 0, takebacks: 0 };
  const mine = { ...friend, id: 'm', date: 1, level: 'moyen', friend: undefined };
  assert.equal(suggestLevel([friend]).id, suggestLevel([]).id); assert.equal(suggestLevel([friend, mine]).id, 'moyen');
});
