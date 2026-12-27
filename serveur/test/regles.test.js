import assert from 'node:assert/strict';
import test from 'node:test';
import { ipKey } from '../src/adresse.js';
import { ALPHABET, CODE, ENDS, FRIEND, NAMES, SPECIALS, STARTS, isName, newCode, newName, readCode, shownName, showCode } from '../src/commun.js';
import { IDLE, INVITE, accepted, apply, colorOf, expiry, isFull, join, newParty, quit, view } from '../src/regles.js';

const LEO = 'Dame du gambit', TOM = 'Tour majestueuse';
const waiting = () => { const p = newParty('w', { name: LEO, hash: 'A' }, 0); join(p, { name: TOM, hash: 'B' }); return p; };
const full = () => { const p = waiting(); assert.equal(apply(p, 'w', { t: 'accept', n: 1 }, 0), null); return p; };
const play = (p, s) => s.split(' ').forEach((u) => assert.equal(apply(p, p.moves.length % 2 ? 'b' : 'w', { t: 'move', n: p.n, ply: p.moves.length, u }, 1), null, u));

test('codes : format, lecture, collage d\'une invitation', () => {
  const seen = new Set();
  for (let i = 0; i < 2000; i++) { const c = newCode(); assert.match(c, CODE); [...c].forEach((x) => seen.add(x)); }
  assert.equal(seen.size, ALPHABET.length);
  assert.equal(readCode(' abcd-efgh '), 'ABCDEFGH'); assert.equal(readCode('abcd efgh'), 'ABCDEFGH');
  assert.equal(readCode('Viens ! Entre le code ABCD-EFGH (valable 24 h).'), 'ABCDEFGH');
  for (const bad of ['', 'ABCD', 'ABCD-EFG0', 'ABCDEFGHJ', null]) assert.equal(readCode(bad), null);
  assert.equal(showCode('ABCDEFGH'), 'ABCD-EFGH');
});
test('pseudos : seulement ceux de la liste', () => {
  assert.equal(STARTS.length * ENDS.flatMap(([, list]) => list).length, 1056); assert.equal(SPECIALS.length, 41); assert.equal(NAMES.length, 1097);
  assert.ok(NAMES.every((x) => x === x.normalize('NFC') && x.length <= 32 && !/’|\bSS\b/.test(x))); for (const x of ['Pion de rang SSS', 'Grand maître aux mille victoires']) assert.ok(isName(x)); assert.equal(new Set(NAMES).size, NAMES.length); assert.ok(isName('Fou de première classe'));
  for (const bad of ['', ' ', 'insta tom', '\u3164', 'Dame\u3164du gambit', 'dame du gambit', ' Dame du gambit', 'Dame  du gambit', 'Dame', 'Pion de rang SS', 'Roi de l’échiquier', 'Maître de l\'échiquier'.normalize('NFD'), 'Tour majestueuse du gambit', 'Léo', '0612345678', '<b>x</b>', 'constructor', 5, null, undefined, ['Dame du gambit'], {}]) assert.equal(isName(bad), false, String(bad));
  for (let i = 0, last = ''; i < 500; i++) { const n = newName(last); assert.ok(isName(n)); assert.notEqual(n, last); last = n; }
  assert.equal(shownName('Léo'), FRIEND); assert.equal(shownName(LEO), LEO);
});
test('limites : une adresse IPv6 compte pour son préfixe /64', () => {
  const same = '2001:db8:1:2::/64';
  for (const ip of ['2001:db8:1:2::1', '2001:0db8:0001:0002:ffff:1:2:3', '2001:DB8:1:2:a:b:c:d', '2001:db8:1:2::']) assert.equal(ipKey(ip), same, ip);
  assert.notEqual(ipKey('2001:db8:1:3::1'), same); assert.equal(ipKey('::1'), '0:0:0:0::/64'); assert.equal(ipKey('fe80::1%eth0'), 'fe80:0:0:0::/64');
  for (const ip of ['1.2.3.4', '::ffff:1.2.3.4', '::ffff:102:304', '0:0:0:0:0:ffff:1.2.3.4']) assert.equal(ipKey(ip), '1.2.3.4', ip);
  assert.equal(ipKey(null), 'local'); assert.equal(ipKey('1:2:3'), '1:2:3');
});
test('on ne joue que son tour, des coups légaux, au bon numéro', () => {
  const p = full(), move = (c, u, ply = p.moves.length, n = 1) => apply(p, c, { t: 'move', n, ply, u }, 1);
  assert.equal(move('b', 'e7e5'), 'tour'); assert.equal(move('w', 'e2e5'), 'illegal'); assert.equal(move('w', 'e2e4', 3), 'decale'); assert.equal(move('w', 'e2e4', 0, 2), 'ancien');
  for (const u of ['', 'e2', 'e2e4x', 5, null, {}]) assert.equal(move('w', u), 'message');
  for (const m of [null, [], 'x', 3]) assert.equal(apply(p, 'w', m, 1), 'message');
  assert.equal(apply(p, 'w', { t: 'triche', n: 1 }, 1), 'message');
  assert.deepEqual(p.moves, []);
  assert.equal(move('w', 'e2e4'), null); assert.equal(move('w', 'd2d4'), 'tour');
  assert.equal(move('w', 'e2e4', 0), 'decale', 'un coup renvoyé après une coupure ne compte pas deux fois');
});
test('personne ne joue tant que l\'invité n\'est pas là', () => {
  const p = newParty('b', { name: LEO, hash: 'A' }, 0);
  assert.equal(apply(p, 'b', { t: 'resign', n: 1 }, 1), 'attente');
  assert.equal(join(p, { name: TOM, hash: 'B' }), 'w'); assert.ok(isFull(p));
});
test('la partie ne commence qu\'avec l\'accord de celui qui a invité', () => {
  const p = waiting(), ask = (c, m) => apply(p, c, { n: 1, ...m }, 50);
  assert.equal(accepted(p), false); assert.equal(expiry(p), INVITE, 'l\'arrivée ne prolonge pas l\'invitation');
  assert.deepEqual([view(p, 'w').ok, view(p, 'w').host, view(p, 'b').host], [false, true, false]);
  for (const c of 'wb') for (const m of [{ t: 'move', ply: 0, u: 'e2e4' }, { t: 'resign' }, { t: 'draw' }, { t: 'again' }]) assert.equal(ask(c, m), 'attente');
  assert.equal(ask('b', { t: 'accept' }), 'attente', 'l\'invité ne s\'accepte pas lui-même');
  assert.equal(ask('w', { t: 'accept' }), null); assert.ok(accepted(p)); assert.equal(expiry(p), 50 + IDLE);
  apply(p, 'w', { t: 'accept', n: 1 }, 900); assert.equal(p.at, 50);
});
test('parties d\'avant cette version : toujours jouables, ancien pseudo caché', () => {
  const old = { n: 1, moves: ['e2e4'], players: { w: { name: 'Léo Martin', hash: 'A' }, b: { name: TOM, hash: 'B' } }, result: null, draw: null, asked: {}, again: null, at: 7 };
  assert.ok(accepted(old)); assert.equal(expiry(old), 7 + IDLE); assert.equal(view(old, 'b').foe, FRIEND); assert.ok(!JSON.stringify([view(old, 'w'), view(old, 'b')]).includes('Martin'));
  assert.equal(apply(old, 'b', { t: 'move', n: 1, ply: 1, u: 'e7e5' }, 8), null);
  const invite = { ...newParty('b', { name: 'Léo', hash: 'A' }, 0) }; join(invite, { name: TOM, hash: 'B' }); assert.equal(view(invite, 'b').host, true);
});
test('quitter : abandon, clé effacée, pas de revanche', () => {
  const p = full(); play(p, 'e2e4 e7e5'); p.draw = 'b';
  assert.equal(quit(p, 'w', 60), false); assert.deepEqual(p.result, { winner: 'b', why: 'abandon' }); assert.equal(p.at, 60);
  assert.equal(colorOf(p, 'A'), null); assert.equal(colorOf(p, undefined), null); assert.ok(isFull(p), 'la place ne se libère pas');
  assert.equal(view(p, 'b').foeLeft, true); assert.equal(view(p, 'b').draw, null);
  assert.equal(apply(p, 'b', { t: 'again', n: 1 }, 70), 'parti');
  assert.equal(quit(p, 'b', 80), true); assert.equal(p.at, 60, 'une partie déjà finie n\'est pas prolongée');
});
test('seuls un coup, l\'accord, la fin et une nouvelle partie prolongent', () => {
  const p = full(), say = (c, t, now) => { const r = apply(p, c, { t, n: p.n }, now); return [r, p.at]; };
  assert.deepEqual(say('w', 'draw', 10), [null, 0]); assert.deepEqual(say('b', 'refuse', 11), [null, 0]);
  apply(p, 'w', { t: 'move', n: 1, ply: 0, u: 'e2e4' }, 12); assert.equal(p.at, 12);
  assert.deepEqual(say('b', 'resign', 20), [null, 20]); assert.deepEqual(say('w', 'resign', 30), ['finie', 20]);
  assert.deepEqual(say('w', 'again', 40), [null, 20]); const once = JSON.stringify(p); assert.deepEqual(say('w', 'again', 50), [null, 20]); assert.equal(JSON.stringify(p), once);
  assert.deepEqual(say('b', 'again', 60), [null, 60]);
});
test('promotion : la pièce choisie est obligatoire', () => {
  const p = full(); play(p, 'a2a4 b7b5 a4b5 a7a6 b5a6 c8b7 a6b7 h7h6');
  assert.equal(apply(p, 'w', { t: 'move', n: 1, ply: 8, u: 'b7a8' }, 1), 'illegal'); play(p, 'b7a8n');
});
test('fins de partie', () => {
  let p = full(); play(p, 'f2f3 e7e5 g2g4 d8h4'); assert.deepEqual(p.result, { winner: 'b', why: 'mat' });
  assert.equal(apply(p, 'w', { t: 'move', n: 1, ply: 4, u: 'e2e4' }, 1), 'finie');
  p = full(); play(p, 'g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1 f6g8'); assert.equal(p.result.why, 'repetition');
  p = full(); apply(p, 'b', { t: 'resign', n: 1 }, 1); assert.deepEqual(p.result, { winner: 'w', why: 'abandon' });
});
test('nulle : proposée, refusée, une fois par tour, puis acceptée', () => {
  const p = full(), draw = (c) => apply(p, c, { t: 'draw', n: 1 }, 1);
  assert.equal(draw('w'), null); assert.equal(p.draw, 'w'); assert.equal(p.result, null);
  assert.equal(draw('w'), null); assert.equal(p.result, null, 'on n\'accepte pas sa propre proposition');
  assert.equal(apply(p, 'w', { t: 'refuse', n: 1 }, 1), 'message');
  assert.equal(apply(p, 'b', { t: 'refuse', n: 1 }, 1), null); assert.equal(draw('w'), 'deja');
  play(p, 'e2e4 e7e5'); assert.equal(draw('w'), null); play(p, 'g1f3'); assert.equal(p.draw, 'w'); play(p, 'b8c6'); assert.equal(p.draw, null);
  assert.equal(draw('b'), null); assert.equal(draw('w'), null); assert.deepEqual(p.result, { winner: null, why: 'accord' });
});
test('revanche : à deux, avec les couleurs inversées', () => {
  const p = full(); assert.equal(apply(p, 'w', { t: 'again', n: 1 }, 1), 'en-cours');
  apply(p, 'w', { t: 'resign', n: 1 }, 1);
  apply(p, 'w', { t: 'again', n: 1 }, 1); apply(p, 'w', { t: 'again', n: 1 }, 1); assert.equal(p.n, 1);
  apply(p, 'b', { t: 'again', n: 1 }, 1);
  assert.equal(p.n, 2); assert.equal(p.players.w.name, TOM); assert.deepEqual([p.moves, p.result, p.again], [[], null, null]);
});
test('durées de vie, et rien de secret dans ce que voit un joueur', () => {
  const p = newParty('w', { name: LEO, hash: 'SECRET' }, 100); assert.equal(expiry(p), 100 + INVITE);
  join(p, { name: TOM, hash: 'SECRET2' }); assert.equal(expiry(p), 100 + INVITE); apply(p, 'w', { t: 'accept', n: 1 }, 200); assert.equal(expiry(p), 200 + IDLE);
  play(p, 'e2e4'); assert.equal(expiry(p), 1 + IDLE);
  assert.ok(!JSON.stringify(view(p, 'w')).includes('SECRET'));
});
