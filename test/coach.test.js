import test from 'node:test';
import assert from 'node:assert/strict';
import { analyse } from '../src/analysis.js';
import { frSan, hanging, reasons } from '../src/coach.js';
import { nodeEngine } from './node-engine.js';
import { exportText, parseBackup } from '../src/backup.js';
import { KINDS as DAILY, record } from '../src/daily.js';
import { Game } from '../src/game.js';
import { LESSONS } from '../src/lessons.js';
import { collect, miss, stepKey } from '../src/review.js';
const why = (fen, u, cp = 50, mate = null) => reasons(fen, { pv: [u], cp, mate }).join(' ');

test('raisons des coups', () => {
  assert.match(why('6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1', 'a1a8'), /mat/);
  assert.match(why('r3k3/8/8/1N6/8/8/5PPP/6K1 w q - 0 1', 'b5c7'), /Fourchette.*roi et la tour/);
  assert.match(why('4k3/8/2n5/8/8/8/5PPP/4KB2 w - - 0 1', 'f1b5'), /Clouage/);
  assert.match(why('4r1k1/ppp2ppp/8/3n4/8/1B6/PPP2PPP/6K1 w - - 0 1', 'b3d5'), /gagnes un cavalier/);
  assert.match(why('r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', 'e1g1'), /roque/);
  assert.equal(frSan('Nbd7'), 'Cbd7'); assert.equal(frSan('e8=Q+'), 'e8=D+');
  assert.equal(hanging('4r1k1/ppp2ppp/8/3n4/8/1B6/PPP2PPP/6K1 w - - 0 1', 'b')[0].square, 'd5');
});
test('analyse : mat du berger subi et dame donnée', async () => {
  const [a, b] = [nodeEngine(), nodeEngine()];
  try {
    const [x, y] = await Promise.all([
      analyse({ color: 'b', moves: 'e2e4 e7e5 d1h5 b8c6 f1c4 g8f6 h5f7'.split(' ') }, a),
      analyse({ color: 'w', moves: 'e2e4 e7e5 g1f3 b8c6 f3e5 c6e5 d1h5 g8f6 h5e5 f8e7 e5e7 d8e7'.split(' ') }, b)]);
    assert.equal(x.moments.at(-1).playedSan, 'Cf6'); assert.equal(x.moments.at(-1).theme, 'mat_subi'); assert.equal(x.moments.at(-1).kind, 'gaffe');
    assert.ok(y.moments.some((m) => m.playedSan === 'Dxe7+' && m.theme === 'prise'), JSON.stringify(y.moments, null, 1));
    assert.ok(x.advice.length && y.advice.length && y.phases.ouverture.moves === 6);
    // Ce que l'appli écrit vraiment doit toujours repasser par la sauvegarde.
    const kept = (g, analysis) => ({ ...new Game(g).toJSON(), date: 1, win: false, text: 'Perdu', analysis });
    const history = [kept({ color: 'b', moves: 'e2e4 e7e5 d1h5 b8c6 f1c4 g8f6 h5f7'.split(' '), series: 'abc' }, x), kept({ color: 'w', moves: 'e2e4 e7e5 g1f3 b8c6 f3e5 c6e5 d1h5 g8f6 h5e5 f8e7 e5e7 d8e7'.split(' ') }, y)];
    let daily = {}; for (let day = 5; day < 7; day++) for (let i = 0; i < DAILY.length; i++) daily = record(daily, day, i !== 1);
    let reviews = collect([], history), steps = {};
    for (const l of LESSONS) { l.steps.forEach((s, i) => { if (s.fen) reviews = miss(reviews, l.id, s); steps[l.id] = { i, key: stepKey(s) }; }); }
    const data = { historique: history, revisions: reviews, defi: daily, etapes: steps, partie: new Game(history[0]).toJSON(), lecons: LESSONS.map((l) => l.id) };
    const keys = Object.keys(data), storage = { length: keys.length, key: (i) => keys[i], getItem: (k) => JSON.stringify(data[k]) };
    assert.equal(parseBackup(exportText(storage)).games, 2); assert.ok(reviews.length > 50);
  } finally { a.close(); b.close(); }
});
