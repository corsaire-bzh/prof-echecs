import test from 'node:test';
import assert from 'node:assert/strict';
import { LESSONS } from '../src/lessons.js';
import { collect, dueNow, grade, keyOf, learned, miss, stepAt, stepKey } from '../src/review.js';
const D = 864e5, t0 = new Date(2026, 11, 27, 18).getTime();
const A = { fen: 'x', text: 'a', answer: ['a1a5'] }, B = { fen: 'x', text: 'b', answer: ['g1f3', 'e2e4'] }, T = { fen: 'x', text: 'lis' };

test('reprise : retrouve l\'étape, même si la leçon a changé', () => {
  const at = { i: 1, key: stepKey(B) };
  assert.equal(stepAt([A, B], at), 1); assert.equal(stepAt([T, A, B], at), 2, 'étape ajoutée avant');
  assert.equal(stepAt([A], at), -1); assert.equal(stepAt([A], undefined), -1);
});
test('exercice raté : revient demain, sans doublon, puis suit la révision normale', () => {
  let l = miss([], 'pieces', A, t0); l = miss(l, 'pieces', A, t0);
  assert.equal(l.length, 1); assert.equal(dueNow(l, t0).length, 0); assert.equal(dueNow(l, t0 + D).length, 1);
  const k = keyOf(l[0]); let t = t0 + D;
  for (const wait of [2, 7, 0]) { l = grade(l, k, true, t); t += wait * D; }
  assert.equal(learned(l), 1);
  assert.equal(learned(miss(l, 'pieces', A, t)), 0, 'raté à nouveau : repart de zéro');
});
test('même position dans deux exercices ou dans une partie : pas de confusion', () => {
  const old = [{ m: { fen: 'x', loss: 40 }, color: 'w', date: 1, wins: 1, due: 5 }];
  let l = miss(miss(old, 'pieces', A, t0), 'pieces', B, t0);
  assert.equal(l.length, 3); l = grade(l, keyOf(l[1]), false, t0);
  assert.deepEqual(l[0], old[0], 'les anciennes révisions ne changent pas');
  const hist = [{ color: 'w', date: 1, analysis: { moments: [{ fen: 'x', kind: 'gaffe', loss: 40 }] } }];
  assert.equal(collect(miss([], 'pieces', A, t0), hist).length, 2);
});
test('chaque exercice a une identité propre dans sa leçon', () => {
  for (const l of LESSONS) { const k = l.steps.filter((s) => s.answer || s.goal || s.line).map(stepKey); assert.equal(new Set(k).size, k.length, l.id); }
});
