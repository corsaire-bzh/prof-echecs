import test from 'node:test';
import assert from 'node:assert/strict';
import { LEARNED, collect, dueNow, grade, learned } from '../src/review.js';
const m = (fen, kind, theme, loss) => ({ fen, kind, theme, loss });
const D = 864e5, t0 = new Date(2026, 11, 27, 18).getTime();
const hist = [{ color: 'w', date: 1, analysis: { moments: [m('a', 'erreur', 'prise', 14), m('b', 'gaffe', 'plan', 40), m('c', 'erreur', 'plan', 15), m('d', 'imprecision', 'prise', 7)] } }, { color: 'b', date: 2 }, { color: 'b', date: 3, analysis: { moments: [m('a', 'erreur', 'prise', 14)] } }];

test('garde les erreurs concrètes, sans doublon, les plus graves d\'abord', () => {
  const l = collect([], hist); assert.deepEqual(dueNow(l, t0).map((x) => x.m.fen), ['b', 'a']);
  assert.equal(collect(l, hist).length, 2);
});
test('réussie : revient à 2 puis 7 jours, puis corrigée pour de bon', () => {
  let l = collect([], hist), t = t0; const due = (x) => dueNow(l, x).some((y) => y.m.fen === 'b');
  l = grade(l, 'b', true, t); assert.ok(!due(t + D)); t += 2 * D; assert.ok(due(new Date(2026, 11, 29, 7).getTime()), 'dès le matin');
  l = grade(l, 'b', true, t); assert.ok(!due(t + 6 * D)); t += 7 * D; assert.ok(due(t));
  l = grade(l, 'b', true, t); assert.ok(!due(t + 400 * D)); assert.equal(learned(l), 1); assert.equal(LEARNED, 3);
  assert.ok(!dueNow(collect(l, hist), t).some((x) => x.m.fen === 'b'), 'ne revient pas par l\'historique');
});
test('ratée : revient demain et repart de zéro', () => {
  let l = grade(collect([], hist), 'b', true, t0); l = grade(l, 'b', false, t0 + 2 * D);
  const x = l.find((y) => y.m.fen === 'b'); assert.equal(x.wins, 0); assert.equal(dueNow(l, t0 + 2 * D).length, 1); assert.equal(dueNow(l, t0 + 3 * D)[0].m.fen, 'b');
});
