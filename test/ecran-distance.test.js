// Les vrais écrans « Jouer à distance », dans un navigateur réduit au strict nécessaire, avec un faux serveur dont on retient ou coupe les réponses.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';

registerHooks({ load(url, context, next) {
  const r = next(url, context);
  if (/\/src\/board\.js$/.test(url)) return { ...r, source: String(r.source).replace('this.onMove = onMove;', 'this.onMove = onMove; globalThis.boards.push(this);') };
  return /\/src\/online\.js$/.test(url) ? { ...r, source: String(r.source).replace('import.meta.env?.VITE_SERVEUR', '"http://s"') } : r;
} });
const boards = globalThis.boards = [];
class El {
  constructor(tag) { Object.assign(this, { tag, kids: [], attrs: {}, style: {}, dataset: {}, className: '', value: '', disabled: false, up: null }); this.classList = { add() {}, remove() {}, toggle() {} }; }
  setAttribute(k, v) { this.attrs[k] = v; if (k === 'hidden') this.hidden = true; }
  addEventListener() {} setPointerCapture() {} focus() {} scrollIntoView() {}
  append(...k) { for (const x of k) { const e = typeof x === 'object' ? x : Object.assign(new El('#text'), { text: String(x) }); e.up = this; this.kids.push(e); } }
  replaceChildren(...k) { this.kids = []; this.append(...k); }
  get children() { return this.kids; }
  set innerHTML(v) { this.replaceChildren(...(v.match(/<(div|svg|span)/g) || []).map((x) => new El(x.slice(1)))); }
  get textContent() { return this.text ?? this.kids.map((k) => k.textContent).join(' '); } set textContent(v) { this.kids = []; this.append(v); }
  all(tag) { return this.kids.flatMap((k) => [...(k.tag === tag ? [k] : []), ...k.all(tag)]); }
  querySelectorAll(tag) { return this.all(tag); }
  remove() { if (this.up) this.up.kids = this.up.kids.filter((k) => k !== this); } showModal() { this.open = true; } close() { this.open = false; this.remove(); }
}
const body = new El('body'), kept = new Map();
globalThis.document = { createElement: (t) => new El(t), body, addEventListener() {}, removeEventListener() {} };
globalThis.localStorage = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)) };
globalThis.WebSocket = class { static OPEN = 1; readyState = 1; sent = []; constructor() { sockets.push(this); } send(x) { this.sent.push(x); } close() {} };
let sockets = [], calls = [], reply;
globalThis.fetch = (url, { body: b }) => { const action = url.split('/').at(-1), call = { action, data: JSON.parse(b) }; calls.push(call); return Promise.resolve(reply(call)); };

const { dateText = () => '?', friendScreen, friendsScreen, onlineRow } = await import('../src/online-screen.js');
const { store } = await import('../src/store.js'), { back = () => {} } = await import('../src/ui.js');
const CODE = 'ABCDEFGH', TOKEN = 'a'.repeat(64), FOE = 'Tour majestueuse';
const base = { n: 1, color: 'w', foe: FOE, foeOnline: true, foeLeft: false, ok: false, host: true, moves: [], result: null, draw: null, again: null, expires: 5 };
const json = (v, status = 200) => Response.json(v, { status }), lost = () => json({}, 404), cut = () => Promise.reject(new TypeError('coupé'));
const settle = async () => { for (let i = 0; i < 12; i++) await new Promise(setImmediate); };
const later = () => { let give; return { wait: new Promise((r) => { give = r; }), give: (v) => give(v) }; };
const clean = () => { kept.clear(); body.kids = []; sockets = []; calls = []; reply = lost; };
const press = (root, text) => { const b = root.all('button').filter((x) => x.textContent.includes(text)).at(-1); assert.ok(b, `bouton « ${text} » dans : ${root.textContent}`); assert.ok(!b.disabled, `« ${text} » est bloqué`); return b.onclick(); };
function open(state) {
  clean(); store.online = { name: 'Dame du gambit', games: [{ code: CODE, token: TOKEN, color: state.color, foe: state.foe, count: 0, over: false }] };
  const root = new El('main'), moves = [], go = (r) => moves.push(r); go.up = (r) => moves.push(r);
  const leave = friendScreen(root, null, go, CODE), tell = (s, i = -1) => sockets.at(i).onmessage({ data: JSON.stringify(s) });
  tell(state);
  return { root, moves, leave, tell, menu: () => root.all('button').find((b) => b.attrs['aria-label'] === 'Menu').onclick() };
}
const keys = () => store.online.games.map((g) => g.token);

test('hôte : un seul appui répond, « Refuser » après « Accepter » est bloqué', async (t) => {
  const s = open(base); t.after(s.leave); press(s.root, 'Accepter');
  assert.deepEqual(sockets.at(-1).sent.map((x) => JSON.parse(x).t), ['accept']);
  const [yes, no] = ['Accepter', 'Refuser'].map((x) => s.root.all('button').find((b) => b.textContent === x)); assert.ok(yes.disabled && no.disabled);
  await no.onclick(); await settle(); assert.deepEqual([calls.length, keys(), s.moves], [0, [TOKEN], []]);
  s.tell({ ...base, foeOnline: false }); assert.ok(s.root.all('button').find((b) => b.textContent === 'Refuser').disabled, 'une nouvelle sans rapport ne débloque rien');
  s.tell({ ...base, ok: true }); assert.match(s.root.textContent, /À toi de jouer/);
});
test('hôte : la réponse perdue avec la connexion peut être redonnée', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const s = open(base); t.after(s.leave); reply = () => json(base); press(s.root, 'Accepter'); sockets.at(-1).onclose({ code: 1006 }); await settle(); t.mock.timers.tick(600); s.tell(base); press(s.root, 'Accepter');
  assert.deepEqual(sockets.at(-1).sent.map((x) => JSON.parse(x).t), ['accept']);
});
for (const [name, state, act] of [['refus', base, (s) => press(s.root, 'Refuser')], ['annulation', { ...base, foe: null }, (s) => press(s.root, 'Annuler')]]) {
  test(`${name} : un 404 ne jette pas la clé d'une partie qui existe`, async (t) => {
    const s = open(state), now = { ...base, ok: name === 'refus' }; t.after(s.leave); reply = (c) => (c.action === 'etat' ? json(now) : lost());
    act(s); await settle(); assert.deepEqual([keys(), s.moves], [[TOKEN], []]); assert.match(s.root.textContent, name === 'refus' ? /trop tard.*À toi de jouer/ : /veut jouer/);
    s.tell(now); if (name === 'refus') s.menu(); else press(s.root, 'Accepter');
  });
  test(`${name} : coupure, clé gardée ; vraie disparition, clé retirée`, async (t) => {
    const s = open(state); t.after(s.leave); reply = cut; act(s); await settle(); assert.deepEqual([keys(), s.moves], [[TOKEN], []]); assert.match(s.root.textContent, /pas encore/);
    press(s.root, name === 'refus' ? 'Répondre' : 'Compris'); reply = lost; act(s); await settle(); assert.deepEqual([keys(), s.moves], [[], ['friends']]);
  });
  test(`${name} : écran quitté avant la réponse, on ne déplace pas le joueur`, async () => {
    const s = open(state), r = later(); reply = () => r.wait; act(s); s.leave(); r.give(json({})); await settle(); assert.deepEqual([keys(), s.moves], [[], []]);
  });
}
const guest = { ...base, color: 'b', host: false };
const quitting = (s) => { s.menu(); press(body, 'Quitter la partie'); };
test('invité : l\'accord arrivé pendant la question la fait reposer', async (t) => {
  const s = open(guest); t.after(s.leave); quitting(s); assert.doesNotMatch(body.textContent, /abandonnes/);
  s.tell({ ...guest, ok: true }); reply = (c) => (c.action === 'etat' ? json({ ...guest, ok: true }) : json({ ...guest, ok: true, result: { winner: 'w', why: 'abandon' } }));
  press(body, 'Quitter'); await settle(); assert.deepEqual([calls.length, keys()], [0, [TOKEN]]); assert.match(body.textContent, /vient de changer.*abandonnes/);
  press(body, 'Quitter'); await settle(); assert.deepEqual([calls.map((c) => c.action), keys(), s.moves], [['etat', 'quitter'], [], ['friends']]);
});
test('invité : l\'accord que la connexion n\'a pas encore apporté compte aussi', async (t) => {
  const s = open(guest), now = { ...guest, ok: true }; t.after(s.leave); reply = () => json(now); quitting(s); press(body, 'Quitter'); await settle();
  assert.deepEqual([calls.map((c) => c.action), keys()], [['etat'], [TOKEN]]); assert.match(body.textContent, /abandonnes/); assert.match(s.root.textContent, /doit jouer/);
});
test('départ : sans réseau rien n\'est envoyé ; écran quitté avant la réponse, on ne déplace pas le joueur', async (t) => {
  let s = open({ ...guest, ok: true }); reply = cut; quitting(s); press(body, 'Quitter'); await settle(); assert.deepEqual([calls.length, keys()], [1, [TOKEN]]); s.leave();
  s = open({ ...guest, ok: true }); const r = later(); reply = (c) => (c.action === 'etat' ? json({ ...guest, ok: true }) : r.wait); quitting(s); press(body, 'Quitter'); await settle();
  s.leave(); r.give(json({ ...guest, ok: true, result: { winner: 'w', why: 'abandon' } })); await settle(); assert.deepEqual([keys(), s.moves], [[], []]);
});

function friends() { const root = new El('main'), moves = []; const leave = friendsScreen(root, null, (r) => moves.push(r)); return { root, moves, leave, type: (code) => { root.all('input')[0].value = code; root.all('form')[0].onsubmit({ preventDefault() {} }); } }; }
const DAY = 24 * 3600e3, names = 'ABCDEFGHJKMNPQRSTUVWXYZ', nth = (i) => `ABCDEFG${names[i]}`, game = (i, over = false) => ({ code: nth(i), token: `g${i}`, color: 'w', foe: FOE, count: 2, over, mine: !over }), entry = (i, at = Date.now()) => ({ code: nth(i), token: `e${i}`, at });
const player = () => { clean(); store.online = { name: 'Dame du gambit', games: [] }; };
test('code entré : la clé est enregistrée avant l\'envoi, et resservie après une réponse perdue', async () => {
  player(); let before; reply = (c) => { if (c.action === 'rejoindre') before = store.entries[0]?.token === c.data.token; return cut(); };
  let s = friends(); s.type(CODE); await settle(); s.leave(); assert.equal(before, true); const { token } = calls.at(-1).data;
  // Appli rouverte, même code retapé.
  s = friends(); reply = (c) => (c.action === 'rejoindre' ? json(guest) : cut()); s.type(CODE); await settle(); s.leave();
  assert.deepEqual([calls.at(-1).data.token, keys(), store.entries, s.moves], [token, [token], [], [`friend/${CODE}`]]);
});
test('code entré : la partie est retrouvée toute seule, même depuis l\'accueil', async () => {
  player(); store.entries = [{ code: CODE, token: TOKEN, at: Date.now() }]; reply = (c) => (c.data.token === TOKEN ? json(guest) : lost());
  onlineRow(() => {}); await settle(); assert.deepEqual([keys(), store.entries], [[TOKEN], []]);
});
test('code entré : oubliée après un refus définitif ou 8 jours, jamais envoyée sans être enregistrée', async (t) => {
  player(); let s = friends(); s.type(CODE); await settle(); s.leave(); assert.deepEqual(store.entries, []); assert.match(s.root.textContent, /ne marche pas/);
  store.entries = [{ code: CODE, token: TOKEN, at: Date.now() - 8 * DAY }]; assert.deepEqual(store.entries, []);
  store.entries = [{ code: CODE, token: TOKEN, at: Date.now() - 7.9 * DAY }]; assert.equal(store.entries.length, 1, 'encore utile : 24 heures d\'invitation et 7 jours de partie');
  store.entries = [{ code: CODE, token: TOKEN, at: Date.now() + DAY }]; assert.equal(store.entries.length, 1, 'horloge remise à l\'heure');
  t.mock.method(console, 'error', () => {}); player(); t.mock.method(localStorage, 'setItem', () => { throw new Error('plein'); }); s = friends(); s.type(CODE); await settle(); s.leave(); assert.equal(calls.length, 0); assert.match(s.root.textContent, /place/);
});
test('« Faites-en votre jeu » : c\'est un adulte qui utilise l\'IA, et rien de privé ne lui est donné', async () => {
  const { yoursScreen } = await import('../src/yours.js'), root = new El('main'); yoursScreen(root, null, () => {}); const text = root.textContent;
  for (const x of ['c\'est un adulte qui l\'utilise, avec son compte.', 'Un adulte lui donne le fichier à changer et lui dit, par exemple\u00a0:', '«\u00a0Voici un fichier de mon jeu d\'échecs.', 'ton nom, ton adresse, ton école, un mot de passe, une clé, un fichier .env, une sauvegarde ni un code de partie.']) assert.ok(text.includes(x), x);
});

test('« Faites-en votre jeu » : le serveur est gratuit, et le guide est proposé', async () => {
  const { SERVER_GUIDE, yoursScreen } = await import('../src/yours.js'), root = new El('main'); yoursScreen(root); const text = root.textContent;
  for (const x of ['c\'est gratuit sur Cloudflare', 'avec un parent.', 'Ouvrir le guide du serveur', 'Codé par Claude Opus\u00a05.6']) assert.ok(text.includes(x), x);
  assert.match(SERVER_GUIDE, /\/MODE-D-EMPLOI-SERVEUR\.md$/);
});
test('code entré : seule une réponse définitive du serveur efface la clé', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 1e12 });
  for (const [name, answer, at, left] of [['404', lost, 1e12 - 2 * DAY, 0], ['404, horloge remise à l\'heure', lost, 1e12 + DAY, 0], ['404, demande peut-être en route', lost, 1e12 - 30e3, 1], ['coupure', cut, 1e12 - 2 * DAY, 1], ['panne', () => json({}, 500), 1e12 - 2 * DAY, 1], ['trop de demandes', () => json({}, 429), 1e12 - 2 * DAY, 1], ['illisible', () => json({}), 1e12 - 2 * DAY, 1]]) {
    player(); store.entries = [{ code: CODE, token: TOKEN, at }]; reply = answer; onlineRow(() => {}); await settle(); assert.equal(store.entries.length, left, name);
  }
});
test('code retapé pendant une ancienne vérification : son 404 en retard n\'efface pas la clé', async (t) => {
  t.mock.timers.enable({ apis: ['Date'] });
  // La vérification part avant l'envoi, ou en même temps.
  for (const first of [true, false]) {
    t.mock.timers.setTime(1e12); player(); store.entries = [{ code: CODE, token: TOKEN, at: 1e12 - DAY }];
    const old = later(); reply = (c) => (c.action === 'etat' ? old.wait : cut()); const s = friends(); if (first) await settle(); s.type(CODE); await settle(); t.mock.timers.setTime(1e12 + 90e3); old.give(json({}, 404)); await settle(); s.leave();
    assert.deepEqual(store.entries, [{ code: CODE, token: TOKEN, at: 1e12 }]);
  }
});
const refuseGames = (t, from = 0) => { t.mock.method(console, 'error', () => {}); const set = localStorage.setItem; let n = 0; t.mock.method(localStorage, 'setItem', (k, v) => { if (k === 'distance' && n++ >= from) throw new Error('plein'); set(k, v); }); };
test('partie créée mais pas enregistrée : c\'est dit, l\'écran ne s\'ouvre pas, l\'invitation est annulée', async (t) => {
  for (const [name, cancelled, text] of [['annulée', () => json({}), /crée un nouveau code\.$/], ['sans réponse', cut, /toute seule en 24 heures/]]) {
    player(); refuseGames(t); reply = (c) => (c.action === 'parties' ? json({ code: CODE, color: 'w' }, 201) : c.action === 'annuler' ? cancelled() : lost());
    const s = friends(); await press(s.root, 'Créer un code'); await settle(); s.leave(); t.mock.restoreAll();
    assert.deepEqual([calls.map((c) => c.action), calls[1].data.token, s.moves, keys()], [['parties', 'annuler'], calls[0].data.token, [], []], name);
    const note = s.root.all('p').find((p) => p.attrs.role === 'alert').textContent; assert.match(note, /n'a pas pu être enregistrée/); assert.match(note, text); assert.ok(!note.includes(CODE));
  }
});
test('partie rejointe mais pas enregistrée : la clé d\'entrée reste, et la partie est retrouvée ensuite', async (t) => {
  player(); refuseGames(t); reply = () => json(guest); const s = friends(); s.type(CODE); await settle(); s.leave(); t.mock.restoreAll();
  assert.deepEqual([s.moves, keys(), store.entries.length], [[], [], 1]); assert.match(s.root.textContent, /Partie trouvée, mais/); const { token } = store.entries[0];
  onlineRow(() => {}); await settle(); assert.deepEqual([keys(), store.entries], [[token], []]);
});
test('au maximum, on refuse sans rien envoyer ni rien perdre', async () => {
  const list = (n, f, from = 0) => Array.from({ length: n }, (_, i) => f(i + from));
  for (const [name, mine, waiting, text] of [['12 parties', list(12, game), [], /12 parties en cours/], ['5 parties et 7 codes', list(5, game), list(7, entry, 5), /attendent une réponse/], ['12 codes', [], list(12, entry), /attendent une réponse/], ['20 parties finies', list(20, (i) => game(i, true)), [], /liste de parties est pleine/]]) for (const act of ['créer', 'entrer']) {
    player(); reply = cut; store.online = { ...store.online, games: mine }; store.entries = waiting; const s = friends(); await settle(); calls = [];
    if (act === 'créer') await press(s.root, 'Créer un code'); else s.type('ZZZZZZZZ'); await settle(); s.leave();
    assert.ok(calls.every((c) => c.action === 'etat'), `${name}, ${act}`); assert.match(s.root.textContent, text); assert.deepEqual([keys(), store.entries.map((x) => x.token)], [mine.map((g) => g.token), waiting.map((x) => x.token)]);
  }
});
test('au maximum, un code déjà envoyé peut être retapé, et les parties en attente sont toutes retrouvées', async () => {
  player(); reply = cut; store.online = { ...store.online, games: Array.from({ length: 11 }, (_, i) => game(i)) }; store.entries = [entry(11), entry(12)]; let s = friends(); await settle(); s.type(nth(11)); await settle(); s.leave(); assert.match(s.root.textContent, /attendent/);
  store.entries = [entry(11)]; s = friends(); await settle(); reply = (c) => (c.action === 'rejoindre' ? json(guest) : cut()); s.type(nth(11)); await settle(); s.leave(); assert.deepEqual([keys().length, keys()[0], store.entries], [12, 'e11', []]);
  // Mémoire laissée par la 1.3 : plus de parties que la limite.
  store.entries = [entry(12), entry(13)]; reply = () => json(guest); onlineRow(() => {}); await settle(); assert.deepEqual([keys().length, store.entries], [14, []]);
});
test('ajouter une partie ne retire aucune partie finie', async () => {
  player(); store.online = { ...store.online, games: Array.from({ length: 14 }, (_, i) => game(i + 8, true)) }; reply = (c) => (c.action === 'parties' ? json({ code: CODE, color: 'w' }, 201) : cut());
  const s = friends(); await settle(); await press(s.root, 'Créer un code'); await settle(); s.leave(); assert.equal(keys().length, 15); assert.ok(store.online.games.some((g) => g.code === CODE));
});
test('mémoire illisible un instant : les clés des parties ne sont pas remplacées par une liste vide', async (t) => {
  t.mock.method(console, 'error', () => {});
  for (const key of ['distance', 'entree']) {
    player(); reply = cut; store.online = { ...store.online, games: [game(0)] }; store.entries = [entry(1)]; const was = new Map(kept), s = friends(); await settle(); s.leave();
    const get = localStorage.getItem; t.mock.method(localStorage, 'getItem', (k) => { if (k === key) throw new Error('lecture'); return get(k); });
    if (key === 'distance') await press(s.root, 'Au hasard'); else { s.type(CODE); await settle(); } localStorage.getItem.mock.restore();
    assert.equal(kept.get(key), was.get(key), key); store.online = { ...store.online, name: 'Dame du gambit' }; assert.equal(keys().length, 1);
  }
});
test('une seule lecture ratée, n\'importe laquelle : aucune autre clé n\'est perdue, et un code retapé garde la sienne', async (t) => {
  t.mock.method(console, 'error', () => {}); const real = localStorage.getItem, others = ['g3', 'g4'], playing = { ...guest, ok: true }, quits = json({ ...playing, result: { winner: 'w', why: 'abandon' } });
  const start = () => { store.online = { name: 'Dame du gambit', games: [{ code: CODE, token: TOKEN, color: 'b', foe: FOE, count: 0, over: false }, game(3), game(4, true)] }; store.entries = [entry(5, Date.now() - DAY), entry(6, Date.now() - DAY)]; };
  const acts = {
    'état reçu': async (s) => s.tell({ ...playing, moves: ['e2e4'] }), départ: async (s) => { reply = (c) => (c.action === 'etat' ? json(playing) : quits.clone()); quitting(s); press(body, 'Quitter'); await settle(); },
    création: async () => { reply = (c) => (c.action === 'parties' ? json({ code: 'ZZZZZZZZ', color: 'w' }, 201) : cut()); const s = friends(); await press(s.root, 'Créer un code'); await settle(); s.leave(); },
    'pseudo choisi': async () => { reply = cut; const s = friends(); await press(s.root, 'Au hasard'); await settle(); s.leave(); },
    'code retapé': async () => { reply = cut; const s = friends(); s.type(nth(5)); await settle(); s.leave(); }, 'liste relue': async () => { reply = (c) => (c.data.token === 'e6' ? json(guest) : cut()); onlineRow(() => {}); await settle(); },
  };
  for (const [name, act] of Object.entries(acts)) for (const key of ['distance', 'entree']) for (let i = 1, more = true; more; i++) {
    const s = open(playing); start(); let n = 0; localStorage.getItem = (k) => { if (k === key && ++n === i) throw new Error('lecture'); return real(k); };
    try { await act(s); } catch (e) { if (e.message !== 'lecture' && e.code !== 'ERR_ASSERTION') throw e; } finally { localStorage.getItem = real; s.leave(); }
    more = n >= i; const got = keys(), left = store.entries.map((x) => x.token), where = `${name}, ${key}, lecture ${i}`;
    for (const k of others) assert.ok(got.includes(k), `${where} : ${k}`); if (name !== 'départ') assert.ok(got.includes(TOKEN), where);
    assert.ok(left.includes('e5'), `${where} : clé d'entrée`); assert.ok(left.includes('e6') || got.includes('e6'), `${where} : clé retrouvée`); assert.ok(i < 60);
  }
});
test('partie finie : une lecture ratée ne fait perdre ni l\'historique, ni l\'analyse déjà faite', (t) => {
  t.mock.method(console, 'error', () => {}); const real = localStorage.getItem, over = { ...guest, ok: true, moves: ['e2e4', 'e7e5'], result: { winner: 'w', why: 'abandon' } };
  for (let i = 1, more = true; more; i++) {
    const s = open({ ...guest, ok: true }); kept.set('historique', JSON.stringify([{ id: `${CODE}-1`, date: 1, moves: ['e2e4', 'e7e5'], analysis: { accuracy: 42 } }, { id: 'autre', date: 1, moves: [] }]));
    let n = 0; localStorage.getItem = (k) => { if (k === 'historique' && ++n === i) throw new Error('lecture'); return real(k); };
    try { s.tell(over); } finally { localStorage.getItem = real; s.leave(); }
    more = n >= i; assert.deepEqual([store.history.length, store.record(`${CODE}-1`).analysis?.accuracy, !!store.record('autre')], [2, 42, true], `lecture ${i}`);
  }
});
test('hôte : on demande de vérifier de vive voix', (t) => { const s = open(base); t.after(s.leave); assert.ok(s.root.textContent.includes('Demande-lui de vive voix s\'il vient de rejoindre.')); });
test('départ : le serveur reçoit ce que la question montrait ; s\'il répond que la partie a changé, on la repose', async (t) => {
  const s = open(guest), now = { ...guest, ok: true }; t.after(s.leave); reply = (c) => (c.action === 'etat' ? json(guest) : json(now, 409)); quitting(s); press(body, 'Quitter'); await settle();
  assert.deepEqual([calls.at(-1).action, calls.at(-1).data, keys(), s.moves], ['quitter', { token: TOKEN, vu: { n: 1, ok: false, over: false } }, [TOKEN], []]); assert.match(body.textContent, /vient de changer.*abandonnes/);
  s.tell(now); reply = (c) => (c.action === 'etat' ? json(now) : json({ ...now, result: { winner: 'w', why: 'abandon' } })); press(body, 'Quitter'); await settle(); assert.deepEqual([calls.at(-1).data.vu, keys(), s.moves], [{ n: 1, ok: true, over: false }, [], ['friends']]);
});
test('départ : une réponse 409 illisible garde la partie', async (t) => { const s = open(guest); t.after(s.leave); reply = (c) => (c.action === 'etat' ? json(guest) : json({ n: 0 }, 409)); quitting(s); press(body, 'Quitter'); await settle(); assert.deepEqual([keys(), s.moves], [[TOKEN], []]); assert.match(s.root.textContent, /illisible/); });

// Parties finies : « Mes progrès » les reçoit même si l'écran de la partie n'est jamais ouvert.
const over = (more) => ({ ...guest, ok: true, moves: ['e2e4', 'e7e5'], result: { winner: 'b', why: 'abandon' }, expires: 1e12 + 7 * DAY, ...more });
const mineOver = () => { player(); store.online = { ...store.online, games: [{ code: CODE, token: TOKEN, color: 'b', foe: FOE, count: 1, over: false }] }; };
const home = async () => { onlineRow(() => {}); await settle(); }, ids = () => store.history.map((r) => r.id).sort();
const block = (t, keys) => { t.mock.method(console, 'error', () => {}); const set = localStorage.setItem; localStorage.setItem = (k, v) => { if (keys.includes(k)) throw new Error('plein'); set(k, v); }; return () => { localStorage.setItem = set; }; };
test('finie en mon absence : enregistrée depuis l\'accueil, une seule fois, avec la date de fin', async () => {
  mineOver(); reply = () => json(over()); await home(); await home();
  assert.deepEqual([ids(), store.history[0].date, store.history[0].win, store.history[0].friend, store.history[0].level, keys()], [[`${CODE}-1`], 1e12, true, FOE, 'distance', [TOKEN]]);
  // Analysée, puis revue à l'écran : ni doublon, ni analyse perdue. Le serveur l'oublie ensuite : elle reste dans « Mes progrès ».
  store.saveRecord({ ...store.history[0], analysis: { accuracy: 7 } }); const s = friendScreen(new El('main'), null, Object.assign(() => {}, { up() {} }), CODE); sockets.at(-1).onmessage({ data: JSON.stringify(over()) }); s();
  await home(); reply = lost; await home(); assert.deepEqual([ids(), store.history[0].analysis, keys()], [[`${CODE}-1`], { accuracy: 7 }, []]);
});
test('finie en mon absence : manche précédente, revanche, partie trop courte ou retrouvée par son code', async () => {
  mineOver(); reply = () => json(over()); await home(); reply = () => json(over({ n: 2, color: 'w', result: null })); await home(); assert.deepEqual(ids(), [`${CODE}-1`]);
  reply = () => json(over({ n: 2, color: 'w' })); await home(); assert.deepEqual([ids(), store.record(`${CODE}-2`).win, store.record(`${CODE}-1`).win], [[`${CODE}-1`, `${CODE}-2`], false, true]);
  mineOver(); reply = () => json(over({ moves: ['e2e4'] })); await home(); assert.deepEqual([ids(), keys()], [[], [TOKEN]]);
  player(); store.entries = [{ code: CODE, token: TOKEN, at: Date.now() }]; reply = () => json(over()); await home(); assert.deepEqual([ids(), keys(), store.entries], [[`${CODE}-1`], [TOKEN], []]);
});
test('finie en mon absence : écriture ou lecture en échec, on réessaie au rafraîchissement suivant, sans doublon', async (t) => {
  for (const found of [false, true]) {
    const start = () => { mineOver(); if (found) { store.online = { ...store.online, games: [] }; store.entries = [{ code: CODE, token: TOKEN, at: Date.now() }]; } kept.set('historique', '[{"id":"autre","date":1,"moves":[]}]'); reply = () => json(over()); };
    start(); const free = block(t, ['historique']); await home(); assert.deepEqual([ids(), keys()], [['autre'], [TOKEN]]); free(); await home(); assert.deepEqual(ids(), [`${CODE}-1`, 'autre']);
    const real = localStorage.getItem;
    for (let i = 1, more = true; more; i++) {
      start(); let n = 0; localStorage.getItem = (k) => { if (k === 'historique' && ++n === i) throw new Error('lecture'); return real(k); };
      try { await home(); } finally { localStorage.getItem = real; }
      more = n >= i; assert.ok(ids().includes('autre')); await home(); assert.deepEqual([ids(), keys()], [[`${CODE}-1`, 'autre'], [TOKEN]]);
    }
  }
});
test('historique plein : la partie, même sortie des 60 dernières, ne revient pas à chaque ouverture', async () => {
  mineOver(); reply = () => json(over()); kept.set('historique', JSON.stringify(Array.from({ length: 60 }, (_, i) => ({ id: `r${i}`, date: 1e12 + 5 + i, moves: [] })))); await home(); await home(); assert.deepEqual([store.history.length, store.record(`${CODE}-1`)], [60, undefined]);
  // Rangée une fois, puis sortie de l'historique : ni l'accueil ni l'écran de la partie ne la remettent.
  mineOver(); reply = () => json(over()); await home(); assert.equal(store.online.games[0].recorded, 1); kept.set('historique', '[]'); await home(); const s = friendScreen(new El('main'), null, Object.assign(() => {}, { up() {} }), CODE); sockets.at(-1).onmessage({ data: JSON.stringify(over()) }); s(); assert.deepEqual(ids(), []);
  reply = () => json(over({ n: 2 })); await home(); assert.deepEqual([ids(), store.online.games[0].recorded], [[`${CODE}-2`], 2], 'la revanche compte');
});
test('pat à distance : expliqué des deux côtés, l\'historique garde le texte court ; nulle d\'accord inchangée', () => {
  const moves = 'e2e3 a7a5 d1h5 a8a6 h5a5 h7h5 h2h4 a6h6 a5c7 f7f6 c7d7 e8f7 d7b7 d8d3 b7b8 d3h7 b8c8 f7g6 c8e6'.split(' ');
  for (const color of ['w', 'b']) { const s = open({ ...base, ok: true, color, moves, result: { winner: null, why: 'pat' }, expires: Date.now() + 1e6 }); assert.match(s.root.textContent, /Pat : partie nulle\. Le roi n'est pas en échec, mais son camp n'a plus aucun coup possible\..*Revanche.*Analyser/); assert.equal(store.history[0].text, 'Pat : partie nulle.'); s.leave(); }
  const s = open({ ...base, ok: true, moves, result: { winner: null, why: 'accord' }, expires: Date.now() + 1e6 }); assert.match(s.root.textContent, /Partie nulle, vous êtes d'accord\./); assert.ok(!/aucun coup/.test(s.root.textContent)); s.leave();
});
test('départ : partie finie mais pas enregistrée, on le dit avant de la retirer de la liste', async (t) => {
  for (const [choice, saved] of [['Réessayer', [`${CODE}-1`]], ['Partir', []]]) {
    const s = open({ ...over(), result: null }); reply = (c) => json(c.action === 'etat' ? { ...over(), result: null } : over({ result: { winner: 'w', why: 'abandon' } })); const free = block(t, ['historique']); quitting(s); press(body, 'Quitter'); await settle();
    assert.deepEqual([keys(), s.moves], [[TOKEN], []]); assert.match(s.root.textContent, /pas réussi à ranger/); press(s.root, 'Réessayer'); assert.deepEqual(s.moves, []); free(); press(s.root, choice); s.leave();
    assert.deepEqual([keys(), s.moves, ids()], [[], ['friends'], saved]);
  }
});
test('revanche et partie disparue : la partie finie n\'est pas perdue en silence', async (t) => {
  let free = block(t, ['historique']), s = open(over()); press(s.root, 'Revanche'); assert.equal(sockets.at(-1).sent.length, 0); assert.match(s.root.textContent, /pas réussi à ranger/); free(); press(s.root, 'Réessayer');
  assert.deepEqual([JSON.parse(sockets.at(-1).sent[0]).t, ids()], ['again', [`${CODE}-1`]]); s.leave();
  free = block(t, ['historique']); s = open(over()); reply = lost; sockets.at(-1).onclose({ code: 1006 }); await settle(); assert.deepEqual(keys(), [TOKEN]); free(); press(s.root, 'Réessayer'); assert.deepEqual([keys(), ids()], [[], [`${CODE}-1`]]); assert.match(s.root.textContent, /n'existe plus/); s.leave();
});

test('« Analyser » n\'est proposé que si la partie est dans « Mes progrès »', (t) => {
  let s = open(over()); assert.match(s.root.textContent, /Analyser/); s.leave();
  const free = block(t, ['historique']); s = open(over()); assert.doesNotMatch(s.root.textContent, /Analyser/); s.leave(); free();
});

const local = (t) => { const d = new Date(t); return `${d.getHours()}\u00a0h\u00a0${String(d.getMinutes()).padStart(2, '0')}`; };
test('la date limite vient du serveur, à l\'heure du téléphone ; sans date sûre, une phrase juste', async () => {
  assert.equal(dateText(new Date(2027, 0, 4, 14, 5).getTime()), 'lundi 4 janvier à 14\u00a0h\u00a005'); for (const bad of [undefined, null, NaN, 9e15]) assert.equal(dateText(bad), '');
  const mine = { ...base, ok: true, moves: ['e2e4'], foeOnline: false }, soon = Date.now() + 3 * DAY, past = Date.now() - 1000;
  let s = open({ ...mine, expires: soon }); assert.ok(s.root.textContent.includes(`t'attendra jusqu'au ${dateText(soon)}.`) && s.root.textContent.includes(local(soon))); assert.doesNotMatch(s.root.textContent, /7 jours/); s.leave();
  s = open({ ...mine, expires: past }); assert.match(s.root.textContent, /t'attendra plusieurs jours\./); reply = lost; sockets.at(-1).onclose({ code: 1006 }); await settle(); assert.ok(s.root.textContent.includes(`gardée jusqu'au ${dateText(past)}.`)); s.leave();
  s = open({ ...mine, expires: soon }); reply = lost; sockets.at(-1).onclose({ code: 1006 }); await settle(); assert.match(s.root.textContent, /n'existe plus\. Une partie s'efface quand personne n'y joue pendant longtemps/); assert.doesNotMatch(s.root.textContent, /7 jours|Invalid|NaN/); s.leave();
});
test('coup pas encore parti : on prévient avant de quitter l\'écran, par la flèche, le bouton Retour ou le menu', (t) => {
  let backs = 0; globalThis.history = { length: 2, back() { backs++; } }; t.after(() => { delete globalThis.history; });
  const mine = { ...base, ok: true }, ways = [(s) => s.root.all('button').find((b) => b.attrs['aria-label'] === 'Retour').onclick(), () => back(), (s) => { s.menu(); press(body, 'Mes parties'); }], left = (s) => backs + s.moves.length;
  const play = () => { const s = open(mine); backs = 0; boards.at(-1).onMove({ from: 'e2', to: 'e4' }); return s; };
  for (const way of ways) {
    let s = open(mine); backs = 0; way(s); assert.equal(left(s), 1, 'rien en attente : départ direct'); assert.equal(body.all('dialog').length, 0); s.leave();
    s = play(); way(s); assert.equal(left(s), 0); assert.match(body.textContent, /pas encore parti.*peut être perdu/); press(body, 'Rester'); assert.deepEqual([left(s), body.all('dialog').length], [0, 0]);
    way(s); press(body, 'Partir quand même'); assert.equal(left(s), 1); s.leave(); back(); assert.equal(body.all('dialog').length, 0, 'plus rien n\'est retenu après le départ');
    // Confirmé pendant la question : on part. Après « Rester », on reste. Refusé, on reste aussi.
    s = play(); way(s); s.tell({ ...mine, moves: ['e2e4'] }); assert.deepEqual([left(s), body.all('dialog').length], [1, 0]); s.leave();
    s = play(); way(s); press(body, 'Rester'); s.tell({ ...mine, moves: ['e2e4'] }); assert.equal(left(s), 0); way(s); assert.equal(left(s), 1); s.leave();
    s = play(); way(s); s.tell({ ...mine, refused: 'illegal' }); assert.deepEqual([left(s), body.all('dialog').length], [0, 0]); assert.match(s.root.textContent, /pas possible/); s.leave();
  }
});
test('écran du code : à donner à son copain seulement', (t) => { const s = open({ ...base, foe: null }); t.after(s.leave); assert.match(s.root.textContent, /à ton copain seulement, à personne d'autre/); });

// « Mes parties » : ce que montre chaque ligne, et le titre de l'écran de la partie.
const rows = () => { const r = new El('main'), leave = friendsScreen(r, null, () => {}); leave(); return r.all('button').filter((b) => b.className === 'row').map((b) => b.textContent.replace(/\s+/g, ' ').trim()); };
const title = (code) => { const r = new El('main'), go = () => {}; go.up = () => {}; friendScreen(r, null, go, code)(); return r.kids[0].textContent.replace(/\s+/g, ' ').trim(); };
const LONG = 'Grand maître à la défense de fer', codeOf = (i) => `ABCDEFG${'HJKMNPQR'[i]}`, key = (i) => String(i).repeat(64);
test('« Mes parties » : trois parties pareilles contre le même copain restent distinctes, et gardent leur repère', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date(2026, 11, 28, 7, 45).getTime() }); player(); reply = cut;
  // Codes entrés dont la réponse s'était perdue : même minute, même couleur, même position.
  const state = { ...guest, foe: LONG, ok: true, moves: ['e2e4'] }; store.entries = [0, 1, 2].map((i) => ({ code: codeOf(i), token: key(i), at: Date.now() })); reply = () => json(state); await home(); reply = cut;
  const was = rows(); assert.equal(was.length, 3); assert.equal(new Set(was).size, 3);
  assert.deepEqual([...was].sort(), [1, 2, 3].map((n) => `À toi de jouer Contre ${LONG} Tu as les noirs, 1 coup Partie ${n} · Commencée aujourd'hui à 7 h 45`)); assert.ok(!was.some((x) => /ABCD|EFG|000|111/.test(x)), 'ni code ni clé');
  const at = (code) => rows().find((x, i) => store.online.games[i].code === code), before = Object.fromEntries(store.online.games.map((g) => [g.code, at(g.code)])); assert.equal(title(codeOf(1)), before[codeOf(1)].match(/Partie .*/)[0].replace(' · ', ' '));
  // Une partie retirée, la liste retournée, une revanche aux couleurs inversées : les autres repères ne bougent pas.
  const gone = store.online.games.at(-1).code; store.online = { ...store.online, games: store.online.games.filter((g) => g.code !== gone).reverse() }; assert.equal(rows().length, 2);
  for (const g of store.online.games) assert.equal(at(g.code), before[g.code]);
  const again = store.online.games[0].code, no = store.online.games[0].no; reply = () => json({ ...state, n: 2, color: 'w', moves: [] }); await home(); reply = cut; assert.equal(at(again), `À toi de jouer Contre ${LONG} Tu as les blancs, pas encore de coup Partie ${no} · Commencée aujourd'hui à 7 h 45`);
  t.mock.timers.setTime(new Date(2026, 11, 29, 9).getTime()); assert.match(at(again), new RegExp(`Partie ${no} · Commencée hier à 7 h 45$`)); t.mock.timers.setTime(new Date(2027, 0, 2).getTime()); assert.match(at(again), new RegExp(`Partie ${no} · Commencée le lundi 28 décembre à 7 h 45$`));
});
test('« Mes parties » : invitation, réponse, fin, refus, et parties d\'une version plus ancienne', async () => {
  player(); reply = cut; const g = (i, more) => ({ code: codeOf(i), token: key(i), color: 'w', foe: FOE, count: 5, over: false, mine: false, ...more });
  store.online = { ...store.online, games: [g(0, { foe: null, count: 0 }), g(1, { ask: true, count: 0 }), g(2, { wait: true, count: 0, color: 'b' }), g(3, { over: true }), g(4, { refused: true, over: true, wait: true }), g(5), g(6), g(7, { mine: true })] };
  const all = ['En attente de ton copain Tu as les blancs Partie 8', `À toi de répondre Contre ${FOE} Tu as les blancs Partie 7`, `En attente de sa réponse Contre ${FOE} Tu as les noirs Partie 6`, `Partie finie Contre ${FOE} Tu as les blancs, 3 coups Partie 5`, `Invitation pas acceptée Contre ${FOE} Tu as les blancs Partie 4`, `À ton copain de jouer Contre ${FOE} Tu as les blancs, 3 coups Partie 3`, `À ton copain de jouer Contre ${FOE} Tu as les blancs, 3 coups Partie 2`, `À toi de jouer Contre ${FOE} Tu as les blancs, 3 coups Partie 1`];
  assert.deepEqual(rows(), all); assert.deepEqual(rows(), all, 'sans réseau, rien ne change d\'une ouverture à l\'autre'); assert.equal(title(codeOf(5)), 'Partie 3 À distance');
  // Première écriture : les numéros montrés sont ceux qui sont gardés. Une nouvelle partie prend le suivant, avec son heure.
  store.entries = [{ code: CODE.replace('H', 'S'), token: 'f'.repeat(64), at: Date.now() }]; reply = (c) => (c.data.token[0] === 'f' ? json({ ...guest, ok: true }) : cut()); await home(); reply = cut;
  assert.deepEqual(store.online.games.map((x) => x.no).sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7, 8, 9]); assert.deepEqual(rows().filter((x) => !/Partie 9/.test(x)).sort(), [...all].sort()); assert.match(rows().find((x) => /Partie 9/.test(x)), /Partie 9 · Commencée aujourd'hui à/);
});
