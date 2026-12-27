import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import { win } from '../src/analysis.js';
import { KINDS, challengeOf, dayOf, isDone, record, resultsOf, streakOf } from '../src/daily.js';
import { PUZZLES } from '../src/daily-puzzles.js';
import { split } from '../src/game.js';
import { nodeEngine } from './node-engine.js';

const all = KINDS.flatMap(({ id }) => PUZZLES[id].map((s) => { const [fen, last, line] = s.split('|'); return { id, fen, last, line: line.split(' ') }; }));

test('le défi change à minuit et reste le même toute la journée', () => {
  const d = dayOf(new Date(2026, 11, 27, 0, 0, 1)); assert.equal(dayOf(new Date(2026, 11, 27, 23, 59)), d); assert.equal(dayOf(new Date(2026, 11, 28)), d + 1);
  for (let i = 0; i < 400; i++) assert.equal(dayOf(new Date(2026, 0, 1 + i, 12)), dayOf(new Date(2026, 0, 1)) + i, 'changement d\'heure');
  const n = PUZZLES.mat1.length;
  assert.deepEqual(challengeOf(d), challengeOf(d));
  for (let i = 1; i < n; i++) for (const [k, p] of challengeOf(d + i).entries()) assert.notEqual(p.fen, challengeOf(d)[k].fen);
});
test('positions uniques, solutions légales, mats vérifiés', () => {
  assert.equal(new Set(all.map((p) => p.fen)).size, all.length);
  for (const { id, fen, last, line } of all) {
    const c = new Chess(fen); assert.ok(c.get(last.slice(2, 4)), fen);
    for (const u of line) c.move(split(u));
    assert.equal(c.isCheckmate(), id !== 'gain', fen); assert.equal(line.length, id === 'mat2' ? 3 : 1, fen);
  }
});
test('mat en deux : le premier coup force le mat quelle que soit la réponse', () => {
  for (const { fen, line } of all.filter((p) => p.id === 'mat2')) {
    const c = new Chess(fen); c.move(split(line[0]));
    for (const r of c.moves()) { c.move(r); assert.ok(c.moves().some((m) => m.endsWith('#')), `${fen} ${r}`); c.undo(); }
  }
});
test('gain de matériel : un seul bon coup, selon Stockfish', { concurrency: true }, async (t) => {
  const list = all.filter((p) => p.id === 'gain');
  await Promise.all([0, 1, 2, 3].map((k) => t.test(`partie ${k + 1}/4`, async () => {
    const e = nodeEngine(), bad = [];
    try {
      for (const { fen, line } of list.filter((_, i) => i % 4 === k)) {
        const ok = ({ lines: [a, b] }) => a.pv[0] === line[0] && a.cp > 100 && win(a.cp) - win(b.cp) > 12;
        if (!ok(await e.search(fen, { movetime: 400, multipv: 2 })) && !ok(await e.search(fen, { movetime: 3000, multipv: 2 }))) bad.push(`${fen} ${line[0]}`);
      }
      assert.deepEqual(bad, []);
    } finally { e.close(); }
  })));
});
test('résultats du jour, série et record', () => {
  const play = (s, day, oks = [true, true, true]) => oks.reduce((x, ok) => record(x, day, ok), s);
  let s = play({}, 10, [true, false]); assert.deepEqual(resultsOf(s, 10), [true, false]); assert.ok(!isDone(s, 10)); assert.equal(streakOf(s, 10), 0);
  s = record(s, 10, true); assert.ok(isDone(s, 10)); assert.equal(streakOf(s, 10), 1); assert.equal(record(s, 10, false), s, 'terminé : ne change plus');
  assert.deepEqual(resultsOf(s, 11), []); assert.equal(streakOf(s, 11), 1, 'la série tient jusqu\'au soir');
  s = play(s, 11); assert.equal(streakOf(s, 11), 2); assert.equal(streakOf(s, 13), 0, 'un jour manqué');
  s = play(s, 13); assert.equal(streakOf(s, 13), 1); assert.equal(s.best, 2);
});
