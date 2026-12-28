// La vraie appli, dans un navigateur réduit au strict nécessaire : une lecture de la mémoire qui échoue ne doit jamais faire perdre ce qui était enregistré.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';
import { miss, stepKey } from '../src/review.js';
import { challengeOf, dayOf } from '../src/daily.js';
import { gamesOf } from '../src/progress.js';
import { lessonOf } from '../src/lessons.js';

const boards = [];
registerHooks({ load(url, context, next) { const r = next(url, context); return /\/src\/board\.js$/.test(url) ? { ...r, source: String(r.source).replace('this.onMove = onMove;', 'this.onMove = onMove; globalThis.boards.push(this);') } : r; } });
class El {
  constructor(tag) { Object.assign(this, { tag, kids: [], attrs: {}, style: {}, dataset: {}, className: '', value: '', disabled: false, up: null, clientWidth: 0 }); this.classList = { add() {}, remove() {}, toggle() {} }; }
  setAttribute(k, v) { this.attrs[k] = v; } addEventListener() {} setPointerCapture() {} focus() {} scrollIntoView() {} querySelector() { return null; }
  append(...k) { for (const x of k) { const e = x && typeof x === 'object' ? x : Object.assign(new El('#text'), { text: String(x) }); e.up = this; this.kids.push(e); } }
  replaceChildren(...k) { this.kids = []; this.append(...k); } get children() { return this.kids; }
  set innerHTML(v) { const text = v.replace(/<[^>]*>/g, ''); this.replaceChildren(...(v.match(/<(div|svg)/g) || []).map((x) => new El(x.slice(1))), ...(text ? [text] : [])); }
  get textContent() { return this.text ?? this.kids.map((k) => k.textContent).join(' '); } set textContent(v) { this.kids = []; this.append(v); }
  all(tag) { return this.kids.flatMap((k) => [...(k.tag === tag ? [k] : []), ...k.all(tag)]); } querySelectorAll(tag) { return this.all(tag); }
  remove() { if (this.up) this.up.kids = this.up.kids.filter((k) => k !== this); } showModal() { this.open = true; } close() { this.open = false; this.remove(); }
}
const app = new El('main'), body = new El('body'), kept = new Map(), listeners = [];
let hash = '', state = null;
const define = (all) => { for (const [k, value] of Object.entries(all)) Object.defineProperty(globalThis, k, { value, configurable: true, writable: true }); };
define({ boards, window: globalThis, scrollTo() {}, addEventListener: (type, f) => { if (type === 'hashchange') listeners.push(f); },
  document: { hidden: true, body, createElement: (t) => new El(t), addEventListener() {}, removeEventListener() {}, getElementById: () => app, querySelectorAll: () => body.all('dialog'), querySelector: () => null },
  location: { get hash() { return hash && `#${hash}`; }, set hash(v) { hash = v.replace('#', ''); state = null; listeners.forEach((f) => f()); }, replace(v) { this.hash = v; }, reload() {} },
  history: { length: 1, get state() { return state; }, replaceState(s) { state = s; }, back() {} },
  localStorage: { get length() { return kept.size; }, key: (i) => [...kept.keys()][i] ?? null, getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => { kept.set(k, String(v)); }, removeItem: (k) => { kept.delete(k); } },
  Worker: class { postMessage(m) { const answer = { uci: 'uciok', isready: 'readyok' }[m]; if (answer) queueMicrotask(() => this.onmessage({ data: answer })); } } });
console.error = () => {}; // les pannes simulées sont voulues
await import('../src/main.js');

const settle = async () => { for (let i = 0; i < 6; i++) await new Promise(setImmediate); };
const show = (route) => { body.kids = []; location.hash = route; };
const press = (root, text) => { const b = root.all('button').filter((x) => x.textContent.includes(text)).at(-1); assert.ok(b, `bouton « ${text} » dans : ${root.textContent.slice(0, 300)}`); return b.onclick(); };
const gear = () => app.all('button').find((b) => b.attrs['aria-label']?.startsWith('Réglages')).onclick();
const menu = () => app.all('button').find((b) => b.attrs['aria-label'] === 'Menu').onclick();
const at = (id, i) => ({ i, key: stepKey(lessonOf(id).steps[i]) });
const FEN = 'rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq - 0 2', MOMENT = { ply: 2, fen: FEN, phase: 'ouverture', kind: 'gaffe', loss: 60, theme: 'mat_subi', text: 'Mat.', played: 'g2g4', playedSan: 'g4', best: 'e2e4', bestSan: 'e4', why: [] };
const ANALYSIS = { accuracy: 42, moments: [MOMENT], phases: {}, advice: [] }, RECORD = (id, more) => ({ id, date: 4, level: 'facile', color: 'w', moves: ['f2f3', 'e7e5'], win: false, text: 'x', ...more });
const missed = (id, i) => miss([], id, lessonOf(id).steps[i], 1)[0], known = (x) => (list) => list.some((y) => (y.lesson === x.lesson && y.step === x.step && y.m.fen === x.m.fen));
const A = missed('pieces', 0), B = missed('pieces', 1), TODAY = dayOf();

// Une rubrique : ce qui est enregistré, ce que fait le joueur, ce qui doit rester quoi qu'il arrive, et ce que l'action ajoute quand tout va bien.
const CASES = {
  'historique : partie finie': { key: 'historique', start: { historique: [RECORD('p1', { analysis: ANALYSIS }), RECORD('p2')], partie: { id: 'p1', date: 4, level: 'facile', color: 'w', moves: ['e2e4', 'e7e5'], ply: 2 } },
    act: async () => { show('play'); await settle(); menu(); press(body, 'Abandonner'); await settle(); }, stays: (l) => l.length === 2 && l.some((r) => r.id === 'p2') && l.find((r) => r.id === 'p1').analysis?.accuracy === 42, done: (l) => l.find((r) => r.id === 'p1').text !== 'x' },
  'révisions : exercice raté en leçon': { key: 'revisions', start: { revisions: [A, B] }, act: async () => { show('lesson/roque'); press(app, 'Suite'); const b = boards.at(-1), good = lessonOf('roque').steps[1].answer; const m = b.moves.find((x) => !good.includes(x.lan)); b.onMove({ from: m.from, to: m.to, promotion: m.promotion }); await settle(); },
    stays: (l) => known(A)(l) && known(B)(l), done: (l) => l.some((x) => x.lesson === 'roque') },
  'révisions : écran « Revois tes erreurs »': { key: 'revisions', start: { revisions: [A, B], historique: [RECORD('p1', { analysis: ANALYSIS })] }, act: async () => { show('review'); await settle(); }, stays: (l) => known(A)(l) && known(B)(l), done: (l) => l.some((x) => x.m.fen === FEN) },
  'révisions : réponse donnée': { key: 'revisions', start: { revisions: [A, B] }, act: async () => { show('review'); const b = app.all('button').filter((x) => x.textContent.includes('Aide')).at(-1); if (b) await b.onclick(); await settle(); }, stays: (l) => known(A)(l) && known(B)(l), done: (l) => l.some((x) => x.due > 1e12) },
  'leçons : leçon terminée': { key: 'lecons', start: { lecons: ['pieces', 'valeurs'], etapes: { echec: at('echec', 3) } }, act: async () => { show('lesson/echec'); press(app, 'Suite'); await settle(); }, stays: (l) => l.includes('pieces') && l.includes('valeurs'), done: (l) => l.includes('echec') },
  'étapes : leçon rouverte': { key: 'etapes', start: { etapes: { echec: at('echec', 3), pieces: at('pieces', 2) } }, act: async () => { show('lesson/echec'); await settle(); }, stays: (v) => v.echec?.i === 3 && v.pieces?.i === 2, done: () => true },
  'étapes : leçon rouverte et avancée': { key: 'etapes', start: { etapes: { roque: at('roque', 3), pieces: at('pieces', 2) } }, act: async () => { show('lesson/roque'); press(app, 'Suite'); await settle(); }, stays: (v) => v.roque?.i >= 3 && v.pieces?.i === 2, done: (v) => v.roque.i === 4 },
  'étapes : leçon terminée': { key: 'etapes', start: { etapes: { echec: at('echec', 3), pieces: at('pieces', 2) } }, act: async () => { show('lesson/echec'); press(app, 'Suite'); await settle(); }, stays: (v) => v.pieces?.i === 2, done: (v) => !v.echec },
  'défi : réponse donnée': { key: 'defi', start: { defi: { day: TODAY, results: [true], last: TODAY - 1, streak: 4, best: 9 } }, act: async () => { show('daily'); press(app, 'Solution'); await settle(); }, stays: (v) => v.day === TODAY && v.results[0] === true && v.results.length <= 2 && v.streak === 4 && v.best === 9 && v.last === TODAY - 1, done: (v) => v.results.length === 2 && v.results[1] === false },
  'défi : dernière réponse, série prolongée': { key: 'defi', start: { defi: { day: TODAY, results: [true, true], last: TODAY - 1, streak: 9, best: 9 } }, act: async () => { show('daily'); press(app, 'Solution'); await settle(); }, stays: (v) => v.results.length >= 2 && v.results[0] && v.results[1] && v.best >= 9 && v.streak >= 9, done: (v) => v.streak === 10 && v.best === 10 && v.last === TODAY },
  'réglages : musique': { key: 'reglages', start: { reglages: { help: false, music: true, track: 'foret', level: 'moyen', color: 'r', mode: 'cachee', file: 'c' } }, act: async () => { show('words'); show(''); gear(); press(body, 'Aucune'); await settle(); }, stays: (v) => v.help === false && v.level === 'moyen' && v.color === 'r' && v.mode === 'cachee' && v.file === 'c', done: (v) => v.music === false },
  'réglages : nouvelle partie': { key: 'reglages', start: { reglages: { help: false, music: false, track: 'foret', level: 'moyen', color: 'w', mode: 'normal', file: 'c' } }, act: async () => { show('new'); press(app, 'Noirs'); press(app, 'Commencer'); await settle(); }, stays: (v) => v.help === false && v.music === false && v.track === 'foret', done: (v) => v.color === 'b' && v.file === 'c' },
  'réglages : aide du professeur': { key: 'reglages', start: { reglages: { help: true, music: false, track: 'foret', level: 'moyen', color: 'r', file: 'c' }, partie: { id: 'p1', date: 4, level: 'facile', color: 'w', moves: [], ply: 0 } }, act: async () => { show('play'); await settle(); menu(); press(body, 'Aide du professeur'); await settle(); }, stays: (v) => v.music === false && v.track === 'foret' && v.color === 'r' && v.file === 'c', done: (v) => v.help === false },
};
const load = (start) => { show('words'); kept.clear(); for (const [k, v] of Object.entries(start)) kept.set(k, typeof v === 'string' ? v : JSON.stringify(v)); };
for (const [name, { key, start, act, stays, done }] of Object.entries(CASES)) test(`${name} : aucune lecture ratée ne fait perdre la rubrique`, async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const real = localStorage.getItem;
  for (let i = 1, more = true; more; i++) for (const all of [false, true]) {
    load(start); let n = 0; localStorage.getItem = (k) => { if (k === key && (++n === i || (all && n > i))) throw new Error('lecture'); return real(k); };
    try { await act(); } finally { localStorage.getItem = real; }
    const now = JSON.parse(kept.get(key)); assert.ok(stays(now), `lecture ${i}${all ? ' et suivantes' : ''} : ${JSON.stringify(now).slice(0, 300)}`);
    assert.ok(app.textContent.length > 20 && !/n'a pas pu s'ouvrir|n'arrive pas/.test(app.textContent), 'l\'écran reste ouvert'); assert.ok(i < 80);
    if (!all) more = n >= i; if (!more) { assert.ok(done(now), JSON.stringify(now).slice(0, 300)); break; }
  }
});
test('partie en cours : une lecture ratée à l\'ouverture ne la remplace pas', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] }); const real = localStorage.getItem, partie = { id: 'p1', date: 4, level: 'facile', color: 'w', moves: ['e2e4', 'e7e5'], ply: 2 };
  for (const route of ['', 'play']) for (let i = 1, more = true; more; i++) {
    load({ partie }); let n = 0; localStorage.getItem = (k) => { if (k === 'partie' && ++n === i) throw new Error('lecture'); return real(k); };
    try { show(route); await settle(); } finally { localStorage.getItem = real; }
    more = n >= i; const now = JSON.parse(kept.get('partie')); assert.deepEqual([now.id, now.moves], ['p1', partie.moves], `lecture ${i}`); assert.ok(app.all('button').length);
  }
});
for (const [name, { key, start, act }] of Object.entries(CASES)) test(`${name} : rubrique absente ou abîmée, l'action est enregistrée comme avant`, async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] }); const results = [];
  for (const bad of [undefined, '{', '', 'null']) {
    const { [key]: _, ...rest } = start; load(bad === undefined ? rest : { ...rest, [key]: bad });
    if (name === 'étapes : leçon terminée') show('lesson/echec'); // sans étape enregistrée, la leçon s'ouvre au début
    else await act();
    const v = kept.get(key); if (v !== undefined && v !== bad) JSON.parse(v); results.push(v === bad ? 'inchangée' : v.replace(/"(date|due|id)":("[^"]*"|\d+)/g, '"$1":0'));
  }
  if (results[0] !== 'inchangée') assert.deepEqual(new Set(results).size, 1, JSON.stringify(results));
});

// Mémoire pleine : l'écriture de cette rubrique échoue, les autres passent.
const blocked = async (key, work) => { const set = localStorage.setItem; localStorage.setItem = (k, v) => { if (k === key) throw new Error('plein'); set(k, v); }; try { await work(); } finally { localStorage.setItem = set; } };
test('leçon finie mais pas enregistrée : c\'est dit, l\'étape reste, et « Réessayer » marche', async () => {
  load({ lecons: ['pieces'], etapes: { echec: at('echec', 3) } }); show('lesson/echec');
  await blocked('lecons', async () => { press(app, 'Suite'); press(app, 'Réessayer'); });
  assert.deepEqual([JSON.parse(kept.get('lecons')), JSON.parse(kept.get('etapes')).echec], [['pieces'], at('echec', 3)]); assert.match(app.textContent, /pas réussi à noter/); assert.doesNotMatch(app.textContent, /Leçon terminée/);
  press(app, 'Réessayer'); assert.deepEqual([JSON.parse(kept.get('lecons')), JSON.parse(kept.get('etapes'))], [['pieces', 'echec'], {}]); assert.match(app.textContent, /Leçon terminée/);
  // Déjà terminée avant : rien à perdre, l'étape s'efface comme d'habitude.
  load({ lecons: ['echec'], etapes: { echec: at('echec', 3) } }); show('lesson/echec'); await blocked('lecons', async () => press(app, 'Suite')); assert.deepEqual(JSON.parse(kept.get('etapes')), {}); assert.match(app.textContent, /Leçon terminée/);
});
test('partie finie contre le professeur mais pas enregistrée : c\'est dit avant qu\'une autre ne la remplace', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] }); load({ partie: { id: 'p1', date: 4, level: 'facile', color: 'w', moves: ['e2e4', 'e7e5'], ply: 2 } });
  await blocked('historique', async () => { show('play'); await settle(); menu(); press(body, 'Abandonner'); await settle(); });
  assert.match(app.textContent, /pas réussi à ranger/); assert.ok(!app.textContent.includes('Analyser')); assert.ok(JSON.parse(kept.get('partie')).resigned); press(app, 'Réessayer'); await settle();
  assert.equal(JSON.parse(kept.get('historique'))[0].id, 'p1'); assert.match(app.textContent, /Analyser/);
});
test('pat contre le professeur : expliqué des deux côtés, « Analyser » et « Rejouer » sont là, l\'historique garde le texte court', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] }); const moves = 'e2e3 a7a5 d1h5 a8a6 h5a5 h7h5 h2h4 a6h6 a5c7 f7f6 c7d7 e8f7 d7b7 d8d3 b7b8 d3h7 b8c8 f7g6 c8e6'.split(' ');
  for (const color of ['w', 'b']) {
    load({ partie: { id: `pat-${color}`, date: 4, level: 'facile', color, moves, ply: moves.length } }); show('play'); await settle();
    assert.match(app.textContent, /Pat : partie nulle\. Le roi n'est pas en échec, mais son camp n'a plus aucun coup possible\./); assert.match(app.textContent, /Analyser.*Rejouer/);
    const r = JSON.parse(kept.get('historique'))[0]; assert.deepEqual([r.id, r.win, r.text], [`pat-${color}`, null, 'Pat : partie nulle.']);
  }
});
for (const [name, act] of [['révision', async () => { show('review'); await press(app, 'Aide'); }], ['défi', async () => { show('daily'); press(app, 'Solution'); }]]) test(`${name} pas enregistrée : rien n'est effacé`, async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] }); load({ revisions: [A, B], defi: { day: TODAY, results: [true, true], last: TODAY - 1, streak: 9, best: 9 }, lecons: ['pieces'], etapes: { pieces: at('pieces', 2) } }); const was = new Map(kept);
  await blocked(name === 'défi' ? 'defi' : 'revisions', act); assert.deepEqual([...kept], [...was]);
});

const GAME = { id: 'p1', date: 4, level: 'facile', color: 'w', moves: ['e2e4', 'e7e5'], ply: 2 }, saved = (k) => JSON.parse(kept.get(k));
test('nouvelle partie : on demande avant de remplacer une partie en cours, et seulement dans ce cas', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] }); const before = { partie: GAME, reglages: { color: 'w', level: 'facile' } };
  load(before); show('new'); press(app, 'Noirs'); press(app, 'Commencer'); assert.match(body.textContent, /partie en cours, au coup 2.*plus la reprendre/); assert.deepEqual([saved('partie'), saved('reglages')], [GAME, before.reglages]);
  press(body, 'Garder ma partie'); await settle(); assert.deepEqual([location.hash, saved('partie').id, saved('partie').moves], ['#play', 'p1', GAME.moves]);
  show('new'); press(app, 'Commencer'); press(body, 'Commencer une nouvelle partie'); await settle(); assert.notEqual(saved('partie').id, 'p1'); assert.equal(location.hash, '#play');
  for (const partie of [undefined, '{', { ...GAME, moves: [], ply: 0 }, { ...GAME, resigned: true }, { ...GAME, moves: ['f2f3', 'e7e5', 'g2g4', 'd8h4'], ply: 4 }]) { load(partie === undefined ? {} : { partie }); show('new'); press(app, 'Commencer'); await settle(); assert.equal(body.all('dialog').length, 0); assert.notEqual(saved('partie').id, 'p1'); assert.equal(location.hash, '#play'); }
});
test('deux parties qui se ressemblent en font deux ; une vraie reprise n\'en fait qu\'une', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1e12 }); load({});
  const begin = () => { show('new'); press(app, 'Blancs'); press(app, 'Premiers pas'); press(app, 'Commencer'); };
  // La partie avance de quelques coups, avec des retours en arrière, puis le joueur abandonne.
  const finish = async (moves, takebacks) => { kept.set('partie', JSON.stringify({ ...saved('partie'), moves, ply: moves.length, takebacks })); show('words'); show('play'); await settle(); menu(); press(body, 'Abandonner'); await settle(); t.mock.timers.tick(1000); };
  begin(); await finish(['e2e4', 'e7e5'], 0); begin(); await finish(['e2e4', 'e7e5', 'g1f3', 'b8c6'], 3);
  assert.deepEqual(gamesOf(saved('historique')).map((g) => g.tries), [1, 1]);
  press(app, 'Reculer'); await settle(); menu(); press(body, 'Abandonner'); await settle(); assert.equal(saved('historique').length, 3); assert.deepEqual(gamesOf(saved('historique')).map((g) => g.tries), [2, 1]);
  // Les anciens enregistrements gardent l'ancienne règle.
  const old = (id, date, moves, takebacks) => ({ id, date, level: 'facile', color: 'w', moves, takebacks, hints: 0, series: null }); assert.equal(gamesOf([old('a', 1, ['e2e4', 'e7e5'], 0), old('b', 2, ['e2e4', 'e7e5', 'g1f3'], 1)]).length, 1);
});
test('partie finie, écriture ratée : « Réessayer » ne crée pas de doublon', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] }); load({ partie: GAME });
  await blocked('historique', async () => { show('play'); await settle(); menu(); press(body, 'Abandonner'); await settle(); press(app, 'Réessayer'); await settle(); }); press(app, 'Réessayer'); await settle(); show('words'); show('play'); await settle(); assert.deepEqual(saved('historique').map((r) => r.id), ['p1']);
});
// Défi : juste ou faux, puis position suivante.
const daily = async (t, ok) => { const b = boards.at(-1); if (!ok) press(app, 'Solution'); for (let i = 0; i < 2; i++) { const { line } = challengeOf(TODAY)[turnOf()]; if (line[2 * i]) { const u = line[2 * i]; b.onMove({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); t.mock.timers.tick(700); } } press(app, turnOf() < 2 ? 'Suivant' : 'Terminer'); await settle(); };
const turnOf = () => Number(app.textContent.match(/(\d) \/ 3/)[1]) - 1;
test('défi : un résultat pas écrit n\'est pas remplacé par le suivant', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  load({}); show('daily'); await blocked('defi', () => daily(t, false)); assert.equal(kept.get('defi'), undefined); await daily(t, true); assert.deepEqual(saved('defi').results, [false, true]); await daily(t, true); assert.deepEqual(saved('defi').results, [false, true, true]); assert.match(app.textContent, /2 \/ 3/); assert.match(app.textContent, /Défi terminé/);
});
test('défi : « bravo » seulement quand les trois réponses sont notées', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  load({}); show('daily'); await blocked('defi', async () => { for (let i = 0; i < 3; i++) await daily(t, true); assert.doesNotMatch(app.textContent, /bravo|undefined/); press(app, 'Réessayer'); assert.match(app.textContent, /pas réussi à noter/); });
  press(app, 'Réessayer'); assert.match(app.textContent, /Tout trouvé du premier coup, bravo/); assert.deepEqual([saved('defi').results, saved('defi').streak], [[true, true, true], 1]);
});
test('restaurer : on rappelle d\'abord de choisir avec un parent', () => {
  load({}); show(''); const create = document.createElement; let picked = 0; document.createElement = (tag) => { const e = create(tag); if (tag === 'input') e.click = () => { picked++; }; return e; };
  try { gear(); press(body, 'Restaurer une progression'); assert.equal(picked, 0); assert.match(body.textContent, /Choisis avec un parent une sauvegarde faite par toi ou ta famille\./); press(body, 'Choisir le fichier'); assert.equal(picked, 1); } finally { document.createElement = create; }
});
test('roue de l\'accueil : musique et progression dans une boîte, qui reste ouverte jusqu\'à ce qu\'on la ferme', () => {
  load({ reglages: { music: true, track: 'foret', level: 'moyen' } }); show(''); const titles = () => body.all('dialog').map((d) => d.all('h2')[0].textContent), on = () => body.all('button').filter((b) => b.attrs['aria-pressed'] === 'true').map((b) => b.textContent);
  assert.doesNotMatch(app.textContent, /Musique|Jazz manouche|Sauvegarder|Restaurer/); assert.match(app.all('button')[0].attrs['aria-label'], /^Réglages : musique et progression$/);
  gear(); assert.deepEqual([titles(), on()], [['Réglages'], ['Forêt lumineuse']]); assert.match(body.textContent, /Sauvegarder ma progression.*Restaurer une progression/);
  press(body, 'Jazz manouche'); assert.deepEqual([titles(), on(), saved('reglages').track, saved('reglages').level], [['Réglages'], ['Jazz manouche'], 'manouche', 'moyen']); press(body, 'Fermer'); assert.deepEqual(titles(), []);
  gear(); assert.deepEqual(on(), ['Jazz manouche']); press(body, 'Restaurer une progression'); assert.deepEqual(titles(), ['Réglages', 'Restaurer une progression']);
  // Retour d'Android : la fenêtre du dessus, puis celle du dessous, puis on quitte.
  assert.equal(globalThis.appBack(), true); assert.deepEqual(titles(), ['Réglages']); assert.equal(globalThis.appBack(), true); assert.deepEqual(titles(), []); assert.equal(globalThis.appBack(), false);
});
