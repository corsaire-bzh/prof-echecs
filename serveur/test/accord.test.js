// Accepter, refuser, quitter : sur un vrai serveur local.
import assert from 'node:assert/strict';
import { before, test } from 'node:test';
import { cancelGame, createGame, joinGame, newToken, quitGame, readGame, seenOf, tryQuit } from '../../src/online.js';
import { LEO, MAX, TOM, open, pair, play, serve, until } from './outils.js';

let url;
before(async () => { ({ url } = await serve()); });
const gone = (p) => assert.rejects(p, (e) => e.gone === true);
async function invited() {
  const ta = newToken(), tb = newToken(), { code } = await createGame(LEO, 'w', ta, url), a = open(code, ta, url);
  await until('ouverte', () => a.state); await joinGame(code, TOM, tb, url); const b = open(code, tb, url);
  await until('demande vue', () => a.state.foe === TOM && b.state); return { a, b, code, ta, tb };
}
test('sans accord, aucun coup ; l\'invité ne peut ni s\'accepter ni annuler', async () => {
  const { a, b, code, tb } = await invited();
  assert.deepEqual([a.state.ok, a.state.host, b.state.ok, b.state.host], [false, true, false, false]);
  a.move('e2e4'); await until('refus', () => a.refusals.includes('attente')); b.act('accept'); await until('refus', () => b.refusals.includes('attente'));
  assert.equal((await readGame(code, tb, url)).ok, false); await gone(cancelGame(code, tb, url)); await gone(joinGame(code, MAX, newToken(), url));
  a.act('accept'); await until('acceptée', () => b.state.ok); await play(a, b, 'e2e4'); await gone(cancelGame(code, a.token, url));
});
test('refuser efface la partie et le code', async () => {
  const { b, code, ta, tb } = await invited(); await cancelGame(code, ta, url);
  await until('invité prévenu', () => b.gone === 'finie'); assert.equal(b.state.ok, false);
  await gone(readGame(code, tb, url)); await gone(joinGame(code, MAX, newToken(), url));
});
test('l\'invité qui repart avant la réponse efface l\'invitation', async () => {
  const { a, code, tb } = await invited(); assert.equal(await quitGame(code, tb, url), null); await until('prévenu', () => a.gone === 'finie');
});
test('quitter une partie en cours, puis à deux', async () => {
  const { a, b, code, ta, tb } = await pair(url); await play(a, b, 'e2e4'); await play(b, a, 'e7e5');
  const last = await quitGame(code, ta, url); assert.deepEqual(last.result, { winner: 'b', why: 'abandon' }); assert.deepEqual(last.moves, ['e2e4', 'e7e5']);
  await until('départ vu', () => b.state.foeLeft); assert.deepEqual(b.state.result, last.result); assert.equal(b.state.foeOnline, false);
  await gone(readGame(code, ta, url)); await until('clé refusée', () => a.gone === 'finie'); assert.equal(await quitGame(code, ta, url), null, 'une seconde demande ne gêne pas');
  b.act('again'); await until('pas de revanche', () => b.refusals.includes('parti')); await gone(joinGame(code, MAX, newToken(), url));
  await quitGame(code, tb, url); await gone(readGame(code, tb, url));
});
test('nulle et revanche répétées : la partie n\'est pas prolongée', async () => {
  const { a, b, code, ta } = await pair(url), end = async () => (await readGame(code, ta, url)).expires;
  const start = await end(); a.act('draw'); a.act('draw'); await until('proposée', () => b.state.draw === 'w'); assert.equal(await end(), start);
  b.act('resign'); await until('finie', () => a.state.result); const over = await end(); assert.ok(over > start);
  for (let i = 0; i < 5; i++) a.act('again'); await until('revanche', () => b.state.again === 'w'); assert.equal(await end(), over);
});
test('départ avec ce que le joueur voyait : refusé si la partie a changé, puis accepté', async () => {
  const { a, b, code, ta, tb } = await invited(), before = await readGame(code, tb, url), quit = (token, s) => tryQuit(code, token, url, seenOf(s));
  a.act('accept'); await until('acceptée', () => b.state.ok); let r = await quit(tb, before); assert.deepEqual([r.left, r.state.ok, r.state.result, r.state.color], [false, true, null, 'b']);
  await play(a, b, 'e2e4'); const playing = b.state; a.act('resign'); await until('finie', () => b.state.result); r = await quit(tb, playing); assert.deepEqual([r.left, r.state.result.why], [false, 'abandon']);
  const over = b.state; a.act('again'); await until('proposée', () => b.state.again); b.act('again'); await until('revanche', () => a.state.n === 2 && b.state.n === 2);
  r = await quit(tb, over); assert.deepEqual([r.left, r.state.n, r.state.result], [false, 2, null]); await play(b, a, 'e2e4');
  r = await quit(tb, b.state); assert.deepEqual([r.left, r.last.result], [true, { winner: 'b', why: 'abandon' }]); assert.ok((await readGame(code, ta, url)).foeLeft);
});
test('ce que le joueur voyait : forme exacte ou rien, et sans lui tout marche comme avant', async () => {
  const { code, ta, tb } = await invited(), send = (extra) => fetch(`${url}/parties/${code}/quitter`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token: tb, ...extra }) }), good = { n: 1, ok: false, over: false };
  for (const vu of [null, 1, 'x', [], {}, { ...good, n: 0 }, { ...good, n: '1' }, { ...good, n: 1.5 }, { ...good, ok: 1 }, { ...good, over: null }, { ...good, plus: 1 }, { n: 1, ok: false }]) assert.equal((await send({ vu })).status, 400, JSON.stringify(vu));
  const r = await send({ vu: { ...good, ok: true } }); assert.equal(r.status, 409); assert.equal((await r.json()).ok, false); assert.equal((await readGame(code, ta, url)).foe, TOM, 'rien n\'a changé');
  const old = await send({}); assert.deepEqual([old.status, await old.json()], [200, {}]); await gone(readGame(code, ta, url));
});
