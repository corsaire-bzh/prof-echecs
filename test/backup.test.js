import test from 'node:test';
import assert from 'node:assert/strict';
import { MAX, exportText, parseBackup, previous, putBack, readBackup, restore } from '../src/backup.js';
import { collect, miss } from '../src/review.js';
import { Game } from '../src/game.js';

function memory(init = {}, quota = Infinity) {
  const m = new Map(Object.entries(init));
  return { get length() { return m.size; }, key: (i) => [...m.keys()][i] ?? null, getItem: (k) => m.get(k) ?? null, clear: () => m.clear(),
    setItem: (k, v) => { if (v.length > quota) throw new Error('quota'); m.set(k, String(v)); }, all: () => Object.fromEntries(m) };
}
const FEN = 'rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq - 0 2', KEPT = 'avant-restauration';
const MOMENT = { ply: 2, fen: FEN, phase: 'ouverture', kind: 'gaffe', loss: 60, theme: 'mat_subi', text: 'Ce coup permet Dh4, échec et mat.', played: 'g2g4', playedSan: 'g4', best: 'e2e4', bestSan: 'e4', why: ['Il prend le centre.'] };
const full = () => Object.fromEntries(Object.entries({
  partie: { id: 'p1', date: 5, level: 'facile', color: 'b', moves: ['e2e4', 'e7e5', 'g1f3'], ply: 2, takebacks: 1, hints: 2 },
  historique: [{ id: 'r1', date: 4, level: 'facile', color: 'w', moves: ['f2f3', 'e7e5', 'g2g4', 'd8h4'], win: false, text: 'Échec et mat « rapide » ♟',
    analysis: { accuracy: 42, moments: [MOMENT], phases: { ouverture: { moves: 2, accuracy: 42, errors: 1 }, finale: { moves: 0, accuracy: null, errors: 0 } }, advice: [{ text: 'Roque tôt.', lesson: 'roque' }, { text: 'Bravo.' }] } }],
  revisions: [{ m: MOMENT, color: 'w', date: 4, wins: 1, due: 9 }, { lesson: 'pieces', step: '2', m: { fen: FEN, loss: 10 }, date: 4, wins: 0, due: 0 }],
  lecons: ['pieces', 'carre'], reglages: { help: false, music: true, level: 'moyen', color: 'r', mode: 'cachee', file: 'c' },
  etapes: { carre: { i: 2, key: 'k' } }, defi: { day: 3, results: [true, false], last: 3, streak: 2, best: 5 }, futur: { a: 1 },
}).map(([k, v]) => [k, JSON.stringify(v)]));

test('exportée puis restaurée, la progression est identique', () => {
  const from = memory(full()), to = memory({ lecons: '["autre"]', reste: '1' });
  const backup = parseBackup(exportText(from));
  assert.deepEqual([backup.games, backup.lessons], [1, 2]);
  restore(to, backup);
  const { [KEPT]: kept, ...now } = to.all(); assert.deepEqual(now, full()); assert.deepEqual(JSON.parse(kept).data, { lecons: '["autre"]', reste: '1' });
});
test('une progression vide se restaure aussi', () => {
  const to = memory(full()); restore(to, parseBackup(exportText(memory()))); assert.deepEqual(Object.keys(to.all()), [KEPT]);
});
test('les mauvais fichiers sont refusés avant de toucher à quoi que ce soit', () => {
  const file = (data, o = {}) => JSON.stringify({ app: 'prof-echecs', version: 1, date: 1, data, ...o });
  const text = exportText(memory(full()));
  for (const bad of ['', 'bonjour', 'null', '[]', '{}', text.slice(0, -20), file({}, { app: 'autre' }), file(null), file({}, { version: undefined }), file({ lecons: ['a'] }), file({ lecons: '{"a":1}' }), file({ lecons: '[' }),
    file({ historique: '[null]' }), file({ revisions: '[{}]' }), file({ partie: '{"moves":["e2e5"]}' }), file({ reglages: 'null' })]) assert.throws(() => parseBackup(bad), /sauvegarde/, bad.slice(0, 80));
  assert.throws(() => parseBackup(file({}, { version: 2 })), /plus récente/);
});
test('si la mémoire est pleine, l\'ancienne progression revient', () => {
  const to = memory({ lecons: '["a"]' }, 20);
  assert.throws(() => restore(to, parseBackup(exportText(memory(full()))))); assert.deepEqual(to.all(), { lecons: '["a"]' });
});
const file = (data) => JSON.stringify({ app: 'prof-echecs', version: 1, date: 1, data: Object.fromEntries(Object.entries(data).map(([k, v]) => [k, JSON.stringify(v)])) });
test('les parties à distance ne sortent pas du téléphone, et y restent', () => {
  const mine = JSON.stringify({ name: 'Dame du gambit', games: [{ code: 'ABCDEFGH', token: 'SECRET' }] }), to = memory({ ...full(), distance: mine, [KEPT]: '{"data":{}}' });
  const text = exportText(to); assert.ok(!text.includes('SECRET') && !text.includes(KEPT));
  // Un ancien fichier avec ses clés, ou un fichier piégé avec une fausse copie de secours : ignorés.
  const old = parseBackup(file({ lecons: ['a'], distance: { games: [{ code: 1 }] }, [KEPT]: { date: 1, data: { lecons: 'piège' } } }));
  assert.deepEqual(Object.keys(old.data), ['lecons']); restore(to, old);
  assert.equal(to.getItem('distance'), mine); assert.equal(to.getItem('lecons'), '["a"]'); assert.ok(!to.getItem(KEPT).includes('SECRET') && !to.getItem(KEPT).includes('piège'));
  const empty = memory(); restore(empty, old); assert.equal(empty.getItem('distance'), null);
});
test('rubriques vérifiées en profondeur', () => {
  const r = JSON.parse(full().historique)[0], x = JSON.parse(full().revisions), a = r.analysis;
  for (const bad of [{ defi: { day: 3, results: { length: 3 } } }, { defi: { day: 3 } }, { defi: { day: 3, results: [1] } }, { defi: { day: 3, results: [true, true, true, true] } }, { defi: { streak: 'x' } },
    { partie: { moves: ['e2e4'], ply: 5 } }, { partie: { color: 'x' } }, { partie: { moves: ['e2e4', 'e7e4'], ply: 1 } }, { partie: { secret: { w: 'd' } } }, { partie: { moves: 'e2e4' } },
    { historique: [{ ...r, id: '' }] }, { historique: [{ ...r, moves: [1] }] }, { historique: [{ ...r, win: 'oui' }] }, { historique: [{ ...r, analysis: {} }] }, { historique: [{ ...r, analysis: { ...a, moments: [{ ...MOMENT, fen: 'x' }] } }] },
    { historique: [{ ...r, analysis: { ...a, moments: [{ ...MOMENT, best: '<b>' }] } }] }, { historique: [{ ...r, analysis: { ...a, phases: { ouverture: null } } }] }, { historique: [{ ...r, analysis: { ...a, advice: [null] } }] },
    { revisions: [{ ...x[0], m: { ...MOMENT, loss: 'x' } }] }, { revisions: [{ ...x[1], step: undefined }] }, { revisions: [{ ...x[0], wins: -1 }] }, { reglages: { file: 'zz' } }, { reglages: { music: 'oui' } }, { reglages: [] }, { etapes: { carre: 3 } }, { etapes: { carre: { i: 'x', key: 'k' } } }, { lecons: [1] }])
    assert.throws(() => parseBackup(file(bad)), /abîmée/, JSON.stringify(bad).slice(0, 100));
});
test('une vraie progression, même ancienne ou partielle, passe toujours', () => {
  const r = JSON.parse(full().historique)[0], secret = new Game({ secret: { w: 'd', b: 'g' }, color: 'b' }); secret.play({ from: 'e2', to: 'e4' }); secret.expose('w');
  const step = { fen: FEN, answer: ['d8h4'] }, live = new Game(); live.play({ from: 'e2', to: 'e4' }); live.play({ from: 'e7', to: 'e5' }); live.back(); live.resign();
  for (const ok of [{}, { partie: null }, { partie: {} }, { partie: new Game() }, { partie: secret }, { partie: live }, { defi: {} }, { defi: { day: 3, results: [] } }, { defi: { day: 3, results: [true] } }, { reglages: {} }, { reglages: { help: true, music: false, nouveau: 1 } }, { etapes: {} }, { historique: [] },
    { historique: [{ ...r, analysis: undefined }] }, { historique: [{ ...r, win: null, analysis: { ...r.analysis, accuracy: null } }] }, { historique: [{ ...r, id: 'ABCDEFGH-1', level: 'distance', friend: 'Léo' }] }, { historique: [{ id: 'vieux', moves: [], date: 1, level: 'ancien', color: 'w', win: true, text: '' }] },
    { historique: [{ ...r, analysis: { ...r.analysis, moments: [{ ...MOMENT, theme: 'autre', kind: 'autre' }] } }] }, { revisions: collect([], [r]) }, { revisions: miss([], 'pieces', step) }, { inconnue: { a: [1] }, constructor: 1 }]) parseBackup(file(ok));
});
test('un fichier trop gros est refusé sans être lu', async () => {
  let read = false; await assert.rejects(readBackup({ size: MAX + 1, text: async () => { read = true; return ''; } }), /trop gros/); assert.equal(read, false);
  assert.throws(() => parseBackup(' '.repeat(MAX + 1)), /trop gros/); assert.equal((await readBackup({ size: 9, text: async () => file({ lecons: ['a'] }) })).lessons, 1);
});
test('l\'ancienne progression reste récupérable, et l\'échange se fait dans les deux sens', () => {
  const to = memory({ lecons: '["a"]', distance: '{"games":[]}' }); assert.equal(previous(to), null); assert.throws(() => putBack(to));
  restore(to, parseBackup(file({ lecons: ['b'] })), { now: 7 }); assert.deepEqual(previous(to), { date: 7, data: { lecons: '["a"]' } });
  putBack(to); assert.equal(to.getItem('lecons'), '["a"]'); assert.deepEqual(previous(to).data, { lecons: '["b"]' }); assert.equal(to.getItem('distance'), '{"games":[]}');
  // Depuis l'écran de secours, la bonne copie n'est pas remplacée par la progression qui plante.
  const crash = memory({ defi: '{"day":1}', [KEPT]: '{"date":7,"data":{"lecons":"[]"}}' }); restore(crash, parseBackup(file({ lecons: ['c'] })), { rescue: true }); assert.deepEqual(previous(crash).data, { lecons: '[]' });
  for (const bad of ['x', '{}', '{"data":{"a":1}}']) assert.equal(previous(memory({ [KEPT]: bad })), null);
});
test('sans place pour la copie, rien ne change', () => {
  const start = { lecons: '["a"]', [KEPT]: '{"data":{}}' }, to = memory(start, 25); assert.throws(() => restore(to, parseBackup(file({ lecons: ['b'] })))); assert.deepEqual(to.all(), start);
});
