// Réponses malformées du serveur : jamais enregistrées ni affichées.
import assert from 'node:assert/strict';
import test from 'node:test';
import { Link, checkCreated, WHY, checkState, createGame, readGame, resultText, summary } from '../src/online.js';

const good = { n: 1, color: 'w', foe: 'Tour majestueuse', foeOnline: true, foeLeft: false, ok: true, host: true, moves: ['e2e4'], result: null, draw: null, again: null, expires: 5 };
const bad = [{ n: 0 }, { n: '1' }, { color: 'x' }, { foe: 5 }, { foe: undefined }, { foe: null }, { ok: undefined }, { ok: 1 }, { moves: null }, { moves: ['e2e9'] }, { moves: [5] }, { moves: ['e2e5'] }, { moves: Array(1001).fill('e2e4') },
  { result: {} }, { result: { winner: 'w', why: 'triche' } }, { result: { winner: 'x', why: 'mat' } }, { draw: 'x' }, { again: true }, { expires: '5' }, { expires: null }];
test('état : complet et connu, sinon refusé', () => {
  assert.deepEqual(checkState({ ...good, intrus: 1 }), good); checkState({ ...good, foe: 'Copain', result: { winner: null, why: 'longue' } }); checkState({ ...good, foe: null, ok: false, moves: [] });
  for (const x of [null, [], 'x', 5, {}]) assert.throws(() => checkState(x), /illisible/);
  for (const x of bad) assert.throws(() => checkState({ ...good, ...x }), /illisible/, JSON.stringify(x).slice(0, 60));
});
test('pseudo inconnu : la partie marche, mais il s\'affiche « Copain »', () => { for (const foe of ['<img src=x>', 'insta tom', 'Pion du futur']) assert.equal(checkState({ ...good, foe }).foe, 'Copain'); });
test('chaque fin de partie a son texte', () => {
  for (const why of WHY) for (const winner of ['w', null]) assert.ok(resultText({ ...good, result: { winner, why } }).text.length > 5);
  assert.match(resultText({ ...good, result: { winner: null, why: 'longue' } }).text, /limite/);
});
test('création : un vrai code et une vraie couleur', () => {
  assert.deepEqual(checkCreated({ code: 'ABCDEFGH', color: 'b', x: 1 }), { code: 'ABCDEFGH', color: 'b' });
  for (const x of [null, {}, { code: 'ABCDEFG0', color: 'w' }, { code: 'ABCDEFGH', color: 'r' }, { code: ['ABCDEFGH'], color: 'w' }]) assert.throws(() => checkCreated(x), /illisible/);
});
test('une réponse HTTP illisible donne une erreur lisible', async (t) => {
  for (const body of ['<html>', '{}', 'null', '{"n":1}']) {
    t.mock.method(globalThis, 'fetch', async () => new Response(body, { status: 200 }));
    await assert.rejects(readGame('ABCDEFGH', 'x', 'http://s'), (e) => /illisible/.test(e.message) && !e.gone);
    await assert.rejects(createGame('Dame du gambit', 'w', 'x', 'http://s'), /illisible/);
  }
});
test('connexion en direct : un message illisible coupe, puis la connexion reprend sans boucle', async (t) => {
  t.mock.method(console, 'warn', () => {}); t.mock.method(globalThis, 'fetch', async () => Response.json(good));
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const sockets = [], old = globalThis.WebSocket;
  globalThis.WebSocket = class { static OPEN = 1; readyState = 1; constructor() { sockets.push(this); } send() {} close() {} };
  const states = [], link = new Link({ code: 'ABCDEFGH', token: 'x', server: 'http://s', onState: (s) => states.push(s) }), settle = async () => { for (let i = 0; i < 20; i++) await new Promise(setImmediate); };
  for (const data of ['{', '{}', JSON.stringify({ ...good, foe: 7 })]) {
    const n = sockets.length; sockets.at(-1).onmessage({ data }); await settle();
    assert.equal(sockets.length, n, 'pas de reconnexion immédiate'); t.mock.timers.tick(15000); assert.equal(sockets.length, n + 1);
  }
  assert.deepEqual(states, []); sockets.at(-1).onmessage({ data: JSON.stringify(good) }); assert.deepEqual(states, [good]);
  link.close(); globalThis.WebSocket = old;
});
test('résumé : attente et réponse à donner', () => {
  const s = { ...good, ok: false, moves: [] }; assert.deepEqual([summary(s).ask, summary(s).wait, summary(s).mine], [true, false, false]);
  assert.deepEqual([summary({ ...s, host: false }).ask, summary({ ...s, host: false }).wait], [false, true]); assert.equal(summary({ ...good, moves: [] }).mine, true);
});
