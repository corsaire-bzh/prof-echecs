import assert from 'node:assert/strict';
import { before, test } from 'node:test';
import { cancelGame, createGame, joinGame, newToken, readGame } from '../../src/online.js';
import { LEO, MAX, TOM, network, open, pair, play, serve, until } from './outils.js';

const ORIGIN = 'https://localhost';
let main;
before(async () => { main = await serve(); });
test('partie complète, triche refusée, revanche', async () => {
  const { a, b } = await pair(main.url);
  b.move('e7e5'); await until('refus', () => b.refusals.includes('tour')); assert.equal(b.pending, null);
  a.move('e2e5'); await until('refus', () => a.refusals.includes('illegal'));
  await play(a, b, 'f2f3'); await play(b, a, 'e7e5'); await play(a, b, 'g2g4'); await play(b, a, 'd8h4');
  assert.deepEqual(a.state.result, { winner: 'b', why: 'mat' });
  a.act('again'); await until('proposée', () => b.state.again === 'w'); b.act('again');
  await until('revanche', () => a.state.n === 2 && b.state.n === 2);
  assert.equal(a.state.color, 'b'); assert.equal(b.state.color, 'w'); assert.ok(a.state.foeOnline && b.state.foeOnline);
  await play(b, a, 'e2e4');
});
test('réseau coupé : le coup joué hors ligne part au retour, une seule fois', async () => {
  const phone = await network(main.port), { a, b } = await pair(main.url, phone.url);
  await play(a, b, 'e2e4'); await play(b, a, 'e7e5');
  phone.set('coupe'); await until('coupure vue', () => a.up === false); await until('absence vue', () => !b.state.foeOnline);
  a.move('g1f3'); assert.equal(b.state.moves.length, 2);
  phone.set('ok'); await until('coup arrivé', () => b.state.moves.length === 3 && !a.pending);
  assert.deepEqual(a.state.moves, ['e2e4', 'e7e5', 'g1f3']); assert.deepEqual(a.refusals, []);
  await play(b, a, 'b8c6'); a.close(); phone.close();
});
test('réseau muet : la panne est détectée, et rien n\'est perdu ni joué deux fois', async () => {
  const phone = await network(main.port), { a, b } = await pair(main.url, phone.url);
  phone.set('muet'); a.move('d2d4');
  await until('silence détecté', () => a.up === false, 12000);
  phone.set('ok'); await until('coup arrivé', () => b.state.moves.length === 1 && !a.pending, 25000);
  assert.deepEqual(b.state.moves, ['d2d4']); a.close(); phone.close();
});
test('appli fermée puis rouverte : la partie est toujours là', async () => {
  const { a, b, code, ta } = await pair(main.url); await play(a, b, 'c2c4'); a.close();
  await until('absence vue', () => !b.state.foeOnline); b.move('c7c5'); await until('coup joué', () => !b.pending);
  assert.deepEqual((await readGame(code, ta, main.url)).moves, ['c2c4', 'c7c5']);
  const again = open(code, ta, main.url); await until('reprise', () => again.state?.moves.length === 2);
  const twice = open(code, ta, main.url); await until('place laissée', () => again.gone === 'ailleurs'); assert.ok(twice.state);
});
test('un code ne sert qu\'une fois ; sans la clé, on ne voit rien', async () => {
  const { code, tb } = await pair(main.url), gone = (p) => assert.rejects(p, (e) => e.gone === true);
  assert.equal((await joinGame(code, TOM, tb, main.url)).foe, LEO, 'même clé : réponse redonnée');
  await gone(joinGame(code, MAX, newToken(), main.url)); await gone(joinGame('ABCDEFGH', MAX, newToken(), main.url));
  await gone(readGame(code, newToken(), main.url)); await gone(cancelGame(code, tb, main.url));
  const spy = open(code, newToken(), main.url); await until('espion refusé', () => spy.gone); assert.equal(spy.state, null);
  const t = newToken(), alone = await createGame(LEO, 'b', t, main.url);
  await gone(cancelGame(alone.code, newToken(), main.url)); await cancelGame(alone.code, t, main.url); await gone(joinGame(alone.code, MAX, newToken(), main.url));
});
test('demandes anormales refusées', async () => {
  const post = (p, body, headers = {}) => fetch(main.url + p, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) });
  const good = { name: LEO, color: 'w', token: newToken() };
  assert.equal((await post('/parties/ABCDEFGH/etat', good, { origin: 'https://pirate.example' })).status, 403);
  const ok = await post('/parties/ABCDEFGH/etat', good, { origin: ORIGIN }); assert.equal(ok.status, 404); assert.equal(ok.headers.get('access-control-allow-origin'), ORIGIN);
  for (const bad of ['', '{', 'null', '[]', 'x'.repeat(2000), { ...good, token: 'court' }]) assert.equal((await post('/parties/ABCDEFGH/etat', bad)).status, 400);
  assert.equal((await post('/parties/ABCDEFGH/rejoindre', { ...good, name: '<script>' })).status, 400);
  for (const name of ['insta tom', '\u3164', 'Léo', 5, null]) { assert.equal((await post('/parties/ABCDEFGH/rejoindre', { ...good, name })).status, 400); }
  assert.equal((await post('/parties', { ...good, name: 'insta tom' })).status, 400);
  for (const p of ['/', '/parties/abc/etat', '/parties/ABCDEFGH/etat/x', '/parties/ABCDEFGH/autre']) assert.equal((await post(p, good)).status, 404);
  assert.equal((await fetch(main.url + '/parties')).status, 404);
  const { a, b } = await pair(main.url); a.ws.send('x'.repeat(300)); await until('message trop long', () => a.up === false); await until('retour', () => a.up);
  for (let i = 0; i < 40; i++) a.ws?.send('{}'); await until('trop de messages', () => a.up === false); assert.deepEqual(b.state.moves, []);
});
test('les essais de codes sont limités', async () => {
  // Fenêtre d'une minute, déjà un peu entamée par les tests précédents.
  let stopped = 0;
  for (let i = 0; i < 25; i++) await joinGame('ABCDEFGH', MAX, newToken(), main.url).catch((e) => { if (!e.gone) { stopped++; assert.match(e.message, /Trop d'essais/); } });
  assert.ok(stopped > 0);
});
test('une partie oubliée est effacée', async () => {
  const quick = await serve({ DUREE_MS: '1500' }), t = newToken(), { code } = await createGame(LEO, 'w', t, quick.url), l = open(code, t, quick.url);
  await until('ouverte', () => l.state); await until('effacée', () => l.gone === 'finie');
  await assert.rejects(joinGame(code, TOM, newToken(), quick.url), (e) => e.gone === true);
});
