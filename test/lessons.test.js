import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import { THEMES, win } from '../src/analysis.js';
import { split } from '../src/game.js';
import { LESSONS, lessonOf } from '../src/lessons.js';
import { nodeEngine } from './node-engine.js';

test('liens des conseils', () => { for (const t of Object.values(THEMES)) assert.ok(lessonOf(t.lesson), t.lesson); });
test('identifiants uniques et phases connues', () => {
  assert.equal(new Set(LESSONS.map((l) => l.id)).size, LESSONS.length);
  for (const l of LESSONS) assert.ok(['bases', 'entrainement', 'ouverture', 'blancs', 'noirs', 'milieu', 'plans', 'finale', 'defis', 'beth', 'blancs2', 'noirs2'].includes(l.phase), l.id);
});
test('étapes complètes et suites rejouables', () => {
  for (const l of LESSONS) for (const [i, s] of l.steps.entries()) {
    const at = `${l.id}#${i}`;
    assert.ok(s.text, at);
    if (s.answer) assert.ok(s.hint && s.done, at);
    if (!s.line) continue;
    const c = new Chess(s.fen), me = s.orientation;
    for (const x of s.line) { assert.equal(c.turn() === me, !!x.mine, at); if (x.mine) assert.ok(x.hint, at); c.move(split(x.move)); }
    assert.ok(s.done && s.line.at(-1).mine, at);
  }
});
test('roque et prise en passant : expliqués avant d\'être demandés', () => {
  const rank = (id) => LESSONS.findIndex((l) => l.id === id);
  const castle = (s) => (s.answer || []).some((a) => { const m = new Chess(s.fen).move(split(a)); return m.isKingsideCastle() || m.isQueensideCastle(); });
  assert.equal(LESSONS.findIndex((l) => l.steps.some(castle)), rank('roque'));
  assert.ok(rank('en-passant') >= 0 && rank('en-passant') < rank('gratuit'));
  const mine = lessonOf('en-passant').steps.flatMap((s) => {
    if (s.answer) return s.answer.map((a) => new Chess(s.fen).move(split(a)));
    const c = new Chess(s.fen); return (s.line || []).map((x) => [x, c.move(split(x.move))]).filter(([x]) => x.mine).map(([, m]) => m);
  });
  assert.equal(mine.length, 5);
  for (const m of mine) assert.ok(m.isEnPassant(), m.san);
});
const groups = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => LESSONS.filter((_, i) => i % 8 === k));
for (const [k, group] of groups.entries()) test(`solutions vérifiées par Stockfish (${k + 1}/8)`, { concurrency: true }, async () => {
  const e = nodeEngine(); const bad = [];
  try {
    for (const l of group) for (const [i, s] of l.steps.entries()) {
      const c = new Chess(s.fen);
      for (const a of s.arrows || []) assert.ok(c.get(a.slice(0, 2)) && (c.attackers(a.slice(2), c.get(a.slice(0, 2)).color).includes(a.slice(0, 2)) || c.get(a.slice(0, 2)).type === 'p'), `${l.id} flèche ${a}`);
      if (!s.answer && !s.goal) continue;
      const best = await e.search(s.fen, { movetime: 600 });
      if (s.goal) { const cp = best.cp < 500 ? (await e.search(s.fen, { movetime: 6000 })).cp : best.cp; if (cp < 500) bad.push(`${l.id}#${i} non gagnant ${cp}`); continue; }
      for (const a of s.answer) {
        const d = new Chess(s.fen); d.move(split(a));
        const cost = async (movetime, top) => win(top.cp) - (100 - win((await e.search(d.fen(), { movetime })).cp));
        const max = s.risky ? 12 : 6;
        // Un calcul court est imprécis : tout dépassement est revérifié plus longuement.
        let loss = d.isCheckmate() ? 0 : await cost(600, best);
        if (loss > max) loss = await cost(4000, await e.search(s.fen, { movetime: 4000 }));
        if (loss > max) bad.push(`${l.id}#${i} ${a} perd ${loss.toFixed(1)} (mieux ${best.move})`);
      }
    }
    assert.deepEqual(bad, []);
  } finally { e.close(); }
});
