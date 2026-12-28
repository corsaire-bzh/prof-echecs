import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import { afterEach, beforeEach, mock, test } from 'node:test';
import { FILE, playIntro } from '../src/intro.js';

// Petit faux navigateur : juste ce que la vidéo utilise.
class El extends EventTarget { constructor(tag) { super(); this.tag = tag; this.style = {}; this.kids = []; } setAttribute() {} removeAttribute(k) { delete this[k]; } append(k) { this.kids.push(k); k.parent = this; } remove() { this.parent.kids = this.parent.kids.filter((x) => x !== this); } focus() {} pause() { this.paused = true; } load() {} play() { this.plays = (this.plays || 0) + 1; return this.refuse?.(this) || Promise.resolve(); } }
let app, body, reduced, refuse;
const fire = (t, name) => t.dispatchEvent(new Event(name));
beforeEach(() => {
  mock.timers.enable({ apis: ['setTimeout'] });
  app = new El('main'); body = new El('body'); reduced = false; refuse = null;
  const page = new EventTarget(), doc = Object.assign(new EventTarget(), { hidden: false, body, getElementById: () => app, createElement: (t) => Object.assign(new El(t), { refuse }) });
  Object.assign(globalThis, { document: doc, matchMedia: () => ({ matches: reduced }), addEventListener: page.addEventListener.bind(page), page });
});
afterEach(() => { mock.timers.reset(); for (const k of ['document', 'matchMedia', 'addEventListener', 'page']) delete globalThis[k]; });
const open = (o) => { const i = playIntro(o), box = body.kids[0]; return { ...i, box, v: box?.kids[0] }; };
const gone = () => { assert.equal(body.kids.length, 0); assert.ok(!app.inert); };

test('la vidéo est embarquée et reste légère', () => { assert.ok(statSync(new URL(`../public/${FILE}`, import.meta.url)).size < 2.5e6); });
test('un toucher coupe la vidéo, et le voile attend que le doigt se lève', async () => {
  const i = open(); assert.ok(app.inert);
  fire(i.box, 'pointerdown'); assert.ok(i.v.paused); mock.timers.tick(1000); assert.equal(body.kids.length, 1);
  fire(page, 'pointerup'); mock.timers.tick(200); assert.equal(await i.done, 'toucher'); gone();
});
test('doigt dont la levée n\'arrive jamais : le voile part après un court délai, ou tout de suite avec Retour', async () => {
  let i = open(); fire(i.box, 'pointerdown'); mock.timers.tick(1400); assert.equal(body.kids.length, 1); mock.timers.tick(200); gone(); assert.equal(await i.done, 'toucher');
  fire(page, 'pointerup'); mock.timers.tick(200); gone(); // levée tardive : sans effet
  i = open(); fire(i.box, 'pointerdown'); i.skip(); gone(); assert.equal(await i.done, 'toucher'); i.skip(); mock.timers.tick(5000); gone();
});
test('voile parti avant la levée du doigt : cette levée n\'appuie sur rien, le toucher suivant marche', async () => {
  let hits = 0;
  for (const early of [() => mock.timers.tick(1600), (i) => i.skip()]) {
    const i = open(); fire(i.box, 'pointerdown'); early(i); await i.done; gone();
    page.addEventListener('click', () => hits++, { once: true });
    fire(page, 'pointerup'); fire(page, 'click'); assert.equal(hits, 0);
    fire(page, 'pointerdown'); fire(page, 'click'); assert.equal(hits, 1); hits = 0;
  }
});
test('fin, erreur, bouton Retour et appli quittée lancent le jeu', async () => {
  for (const [act, why] of [[(i) => fire(i.v, 'ended'), 'fin'], [(i) => fire(i.v, 'error'), 'erreur'], [(i) => i.skip(), 'retour'], [() => { document.hidden = true; fire(document, 'visibilitychange'); }, 'appli quittée']]) {
    const i = open(); act(i); assert.equal(await i.done, why); gone();
  }
});
test('une vidéo qui ne démarre pas ou se bloque ne retient pas le joueur', async () => {
  let i = open(); mock.timers.tick(2600); assert.equal(await i.done, 'trop lent'); gone();
  i = open(); fire(i.v, 'playing'); mock.timers.tick(9000); assert.equal(body.kids.length, 1);
  fire(i.v, 'waiting'); mock.timers.tick(2600); assert.equal(await i.done, 'trop lent'); gone();
  i = open(); fire(i.v, 'playing'); mock.timers.tick(22100); assert.equal(await i.done, 'trop long'); gone();
});
test('son refusé : lecture muette ; lecture refusée : le jeu commence', async () => {
  refuse = (v) => (v.muted ? null : Promise.reject(new Error('son')));
  let i = open(); await new Promise(setImmediate); assert.ok(i.v.muted); assert.equal(i.v.plays, 2); i.skip(); await i.done;
  refuse = () => Promise.reject(new Error('non')); i = open(); assert.equal(await i.done, 'erreur'); gone();
});
test('muette sans musique, absente si les animations sont réduites', async () => {
  const i = open({ muted: true }); assert.ok(i.v.muted); i.skip(); await i.done;
  reduced = true; assert.equal(await playIntro().done, 'mouvement réduit'); gone();
});
