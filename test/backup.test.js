import test from 'node:test';
import assert from 'node:assert/strict';
import { MAX, exportText, parseBackup, previous, putBack, readBackup, repair, restore } from '../src/backup.js';
import { collect, miss } from '../src/review.js';
import { Game } from '../src/game.js';

console.error = console.warn = () => {}; // les pannes simulées sont voulues
// `fails(n)` : l'écriture ou le retrait numéro n échoue. `blind(n, k)` : la lecture numéro n échoue (erreur, ou valeur manquante si 'vide').
function memory(init = {}, quota = Infinity, fails = () => false, blind = () => false) {
  const m = new Map(Object.entries(init)); let n = 0, r = 0;
  const look = (k, v) => { r += 1; const b = blind(r, k); if (b === 'vide') return null; if (b) throw new Error('lecture'); return v; };
  const step = () => { n += 1; if (fails(n)) throw new Error('panne'); };
  return { get length() { return look('#', m.size) ?? 0; }, key: (i) => look('#', [...m.keys()][i] ?? null), getItem: (k) => look(k, m.get(k) ?? null), get reads() { return r; }, see() { blind = () => false; }, clear: () => { throw new Error('rien ne doit être vidé'); }, get steps() { return n; }, heal() { fails = () => false; },
    removeItem: (k) => { step(); m.delete(k); }, setItem: (k, v) => { step(); if (v.length > quota) throw new Error('quota'); m.set(k, String(v)); }, all: () => Object.fromEntries(m) };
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
  const out = exportText(memory({ ...full(), distance: '{"name":"","games":[{"code":"ABCDEFGH","token":"SECRET","no":41,"since":1234567,"recorded":77}]}' })); for (const x of ['distance', 'ABCDEFGH', 'SECRET', '"since"', '1234567', '"recorded"']) assert.ok(!out.includes(x), x);
  const mine = JSON.stringify({ name: 'Dame du gambit', games: [{ code: 'ABCDEFGH', token: 'SECRET', no: 41, since: 1234567, recorded: 77 }] }), to = memory({ ...full(), distance: mine, [KEPT]: '{"data":{}}' });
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

// Chaque étape tombe en panne à son tour : une fois, ou elle et toutes les suivantes, ou toute écriture trop longue.
const DOING = 'restauration-en-cours', ONLINE = { distance: '{"name":"","games":[{"code":"ABCDEFGH","token":"CLE"}]}', entree: '[{"code":"HGFEDCBA","token":"CLE2","at":1}]' };
const OPERATIONS = {
  'restaurer un fichier': (s) => restore(s, parseBackup(file({ lecons: ['b'], defi: {}, nouveau: 'x' })), { now: 7 }),
  'remettre la progression d\'avant': (s) => putBack(s),
  'restaurer depuis l\'écran de secours': (s) => restore(s, parseBackup(file({ lecons: ['c'] })), { rescue: true, now: 7 }),
};
for (const [name, run] of Object.entries(OPERATIONS)) test(`panne à chaque étape : ${name}`, () => {
  const start = { ...full(), ...ONLINE, reste: '1', [KEPT]: JSON.stringify({ date: 3, data: { lecons: '["vieux"]', partie: 'null' } }) }, good = memory(start); run(good);
  assert.ok(good.steps > 5); assert.equal(good.getItem(DOING), null); for (const k of Object.keys(ONLINE)) assert.equal(good.getItem(k), ONLINE[k]);
  for (let i = 1; i <= good.steps; i++) for (const fails of [(n) => n === i, (n) => n >= i, (n) => n === i || n === i + 1, (n) => n >= i && n % 2 === i % 2]) {
    const s = memory(start, Infinity, fails); let error;
    try { run(s); } catch (e) { error = e; }
    assert.ok(error, `étape ${i}`); for (const k of Object.keys(ONLINE)) assert.equal(s.getItem(k), ONLINE[k]);
    if (!error.partial) { assert.deepEqual(s.all(), start, `étape ${i}`); continue; }
    // Le retour en arrière a échoué aussi : tout est encore là, dans la copie. À l'ouverture suivante, tout revient.
    const copy = JSON.parse(s.getItem(DOING)); assert.deepEqual([copy.data.lecons, copy.data.historique, copy.before], [start.lecons, start.historique, start[KEPT]]);
    s.heal(); assert.equal(repair(s), true); assert.deepEqual(s.all(), start, `étape ${i}, réparée`);
  }
});
test('appli fermée en pleine restauration : la progression revient à l\'ouverture', () => {
  const start = { ...full(), ...ONLINE }, good = memory(start); OPERATIONS['restaurer un fichier'](good);
  for (let i = 2; i <= good.steps; i++) { // tout s'arrête après l'étape i - 1 : aucun retour en arrière n'a lieu
    const s = memory(start, Infinity, (n) => n >= i); assert.throws(() => OPERATIONS['restaurer un fichier'](s)); s.heal(); assert.equal(repair(s), true); assert.deepEqual(s.all(), start);
  }
  const calm = memory(start); assert.equal(repair(calm), true); assert.deepEqual([calm.steps, calm.all()], [0, start]);
  for (const bad of ['{', '{}', '{"data":{"a":1},"before":null}']) { const s = memory({ ...start, [DOING]: bad }); assert.equal(repair(s), true); assert.equal(s.steps, 0); }
});
// État laissé par une restauration coupée au milieu.
const halfway = (start, step = 5) => { const s = memory(start, Infinity, (n) => n >= step); assert.throws(() => OPERATIONS['restaurer un fichier'](s)); return s.all(); };
test('réparation : chaque lecture tombe en panne à son tour, rien n\'est perdu', () => {
  const start = { ...full(), ...ONLINE, reste: '1', [KEPT]: '{"date":3,"data":{}}' }, half = halfway(start), good = memory(half); assert.notDeepEqual(half, start); assert.equal(repair(good), true); assert.ok(good.reads > 10);
  let refused = 0;
  for (let i = 1; i <= good.reads; i++) for (const blind of [(n) => n === i, (n) => n >= i, (n) => n === i && 'vide', (n) => n >= i && 'vide']) {
    // Longueur ou nom de clé manquants : un vrai navigateur ne le fait pas en silence.
    const s = memory(half, Infinity, undefined, (n, k) => { const b = blind(n); return b === 'vide' && k === '#' ? true : b; }), was = s.all(), ok = repair(s);
    if (ok) { assert.deepEqual(s.all(), start, `lecture ${i}`); continue; }
    refused++; assert.deepEqual([s.all(), s.steps], [was, 0], `lecture ${i} : rien n'est écrit`);
    s.see(); assert.equal(repair(s), true); assert.deepEqual(s.all(), start);
  }
  assert.ok(refused > 10);
});
test('réparation : lecture en panne au second essai, après des écritures ratées : la copie reste', () => {
  const start = { ...full(), ...ONLINE, reste: '1' }, half = halfway(start), good = memory(half); repair(good);
  for (let i = 1; i <= good.steps; i++) {
    let broken = false; const s = memory(half, Infinity, (n) => { broken ||= n >= i; return n >= i; }, () => broken);
    assert.equal(repair(s), false); assert.equal(s.all()[DOING], half[DOING]); s.see(); s.heal(); assert.equal(repair(s), true); assert.deepEqual(s.all(), start, `étape ${i}`);
  }
});
test('restauration : lecture en panne, avant ou pendant le retour en arrière, toujours annoncée juste', () => {
  const start = { ...full(), ...ONLINE, reste: '1', [KEPT]: '{"date":3,"data":{"lecons":"[]"}}' };
  for (const [name, run] of Object.entries(OPERATIONS)) {
    const good = memory(start); run(good);
    for (let i = 1; i <= good.reads; i++) { const s = memory(start, Infinity, undefined, (n) => n === i); try { run(s); } catch { assert.deepEqual([s.all(), s.steps], [start, 0], `${name}, lecture ${i}`); } }
    for (let i = 2; i <= good.steps; i++) {
      let broken = false; const s = memory(start, Infinity, (n) => { broken ||= n >= i; return n >= i; }, () => broken); let error;
      try { run(s); } catch (e) { error = e; }
      assert.equal(error.partial, true, `${name}, étape ${i}`); s.see(); s.heal(); assert.equal(repair(s), true); assert.deepEqual(s.all(), start);
    }
  }
});
test('marque illisible : écran « Réessayer » ; marque invalide : l\'accueil s\'ouvre et rien n\'est touché', () => {
  const start = { ...full(), ...ONLINE };
  for (const how of [true, 'vide']) { const s = memory({ ...start, [DOING]: '{' }, Infinity, undefined, (n, k) => k === DOING && how); assert.equal(repair(s), false); assert.equal(s.steps, 0); }
  for (const bad of ['', '{', 'null', '5', '[]', '{}', '{"data":[]}', '{"data":{"a":1},"before":null}', '{"data":{"a":"1"}}', '{"data":{"a":"1"},"before":2}']) {
    const s = memory({ ...start, [DOING]: bad }), was = s.all(); assert.equal(repair(s), true, bad); assert.deepEqual([s.all(), s.steps], [was, 0]);
    OPERATIONS['restaurer un fichier'](s); assert.equal(s.getItem('lecons'), '["b"]'); assert.equal(s.getItem(DOING), null, 'une restauration reste possible'); assert.equal(previous(s).data.lecons, start.lecons);
  }
  // Les clés des parties à distance ne servent pas à réparer : illisibles, elles ne bloquent rien.
  const s = memory(halfway(start), Infinity, undefined, (n, k) => k in ONLINE); assert.equal(repair(s), true); assert.deepEqual(s.all(), start);
});
test('en pleine session, une ancienne progression ne passe jamais par-dessus la nouvelle', () => {
  const played = { lecons: '["joué depuis"]', [DOING]: JSON.stringify({ date: 1, data: { lecons: '["a"]' }, before: null }) };
  for (const run of [OPERATIONS['restaurer un fichier'], OPERATIONS['restaurer depuis l\'écran de secours']]) { const s = memory(played); assert.throws(() => run(s), (e) => e.partial === true); assert.deepEqual([s.all(), s.steps], [played, 0]); }
});
test('écran de secours : une copie d\'avant illisible n\'est pas remplacée', () => {
  const start = { defi: '{"day":1}', [KEPT]: '{"date":7,"data":{"lecons":"[]"}}' };
  for (const how of [true, 'vide']) { const s = memory(start, Infinity, undefined, (n, k) => k === KEPT && how); assert.throws(() => OPERATIONS['restaurer depuis l\'écran de secours'](s)); assert.deepEqual(s.all(), start); }
});
test('tant que la réparation échoue, une autre restauration ne démarre pas', () => {
  const s = memory({ lecons: '["mélange"]', [DOING]: JSON.stringify({ date: 1, data: { lecons: '["a"]' }, before: null }) }, Infinity, () => true), was = s.all();
  assert.throws(() => OPERATIONS['restaurer un fichier'](s), /réparée/); assert.deepEqual(s.all(), was);
});
test('code entré et copie en cours : ni exportés, ni acceptés depuis un fichier', () => {
  const text = exportText(memory({ ...full(), ...ONLINE, [DOING]: '{"x":"SECRET"}' })); assert.ok(!/CLE|SECRET/.test(text));
  assert.deepEqual(Object.keys(parseBackup(file({ lecons: ['a'], entree: [{ code: 'X' }], [DOING]: { data: {} } })).data), ['lecons']);
});
// Comme un vrai téléphone : la place est comptée en tout, pas valeur par valeur.
function phone(init, room) {
  const s = memory(init), set = s.setItem, size = () => Object.entries(s.all()).reduce((n, [k, v]) => n + k.length + v.length, 0);
  s.setItem = (k, v) => { if (size() - (s.getItem(k)?.length ?? -k.length) + v.length > room.max) throw new Error('plein'); set(k, v); };
  return Object.assign(s, { size });
}
test('mémoire presque pleine, à toutes les tailles : restauré en entier, ou exactement comme avant', () => {
  const start = { ...ONLINE, a: 'x'.repeat(900), b: 'y', c: 'z'.repeat(40), [KEPT]: '{"date":1,"data":{}}' }, next = { data: { a: 'n', b: 'm'.repeat(700), c: 'k'.repeat(300), d: 'l'.repeat(200) } };
  let done = 0, kept = 0;
  for (let max = phone(start, { max: 1e9 }).size(); max < 6000; max += 7) {
    const s = phone(start, { max });
    try { restore(s, next, { now: 7 }); done++; assert.equal(s.getItem('d'), next.data.d); assert.equal(previous(s).data.a, start.a); assert.equal(s.getItem(DOING), null); }
    catch (e) { kept++; assert.equal(e.partial, undefined, `place ${max}`); assert.deepEqual(s.all(), start); }
  }
  assert.ok(done > 50 && kept > 50);
});
