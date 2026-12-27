// L'enregistrement échoue : la partie en mémoire ne doit pas avancer. La vraie classe Partie, avec un faux stockage.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';

registerHooks({ resolve: (name, context, next) => (name === 'cloudflare:workers' ? { url: 'data:text/javascript,export class DurableObject { constructor(ctx, env) { this.ctx = ctx; this.env = env; } }', shortCircuit: true } : next(name, context)) });
globalThis.WebSocketRequestResponsePair = class {};
const { Partie } = await import('../src/index.js');

const LEO = 'Dame du gambit', TOM = 'Tour majestueuse', A = 'a'.repeat(64), B = 'b'.repeat(64);
async function table() {
  const kept = new Map(), t = { fail: null, writes: 0, kept };
  const storage = {
    get: async (k) => structuredClone(kept.get(k)), deleteAlarm: async () => {}, deleteAll: async () => kept.clear(),
    // Tout ou rien, comme la vraie transaction.
    async transaction(work) {
      const draft = new Map(kept);
      await work({ put: async (k, v) => { if (t.fail === 'put') throw new Error('disque'); draft.set(k, structuredClone(v)); }, setAlarm: async (v) => { if (t.fail === 'alarme') throw new Error('alarme'); draft.set('alarme', v); } });
      kept.clear(); for (const [k, v] of draft) kept.set(k, v); t.writes++;
    },
  };
  const sockets = [], ctx = { storage, setWebSocketAutoResponse() {}, blockConcurrencyWhile: (f) => f(), getWebSockets: (tag) => sockets.filter((s) => !tag || s.tag === tag), getWebSocketAutoResponseTimestamp: () => null };
  t.party = new Partie(ctx, {}); await new Promise(setImmediate);
  t.socket = async (token) => {
    const tag = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token)))].map((x) => x.toString(16).padStart(2, '0')).join('');
    let at = { hash: tag, at: Date.now() }; const s = { tag, sent: [], closed: null, readyState: 1, send: (x) => s.sent.push(JSON.parse(x)), close: (c) => { s.closed = c; }, serializeAttachment: (v) => { at = v; }, deserializeAttachment: () => at };
    sockets.push(s); return s;
  };
  await t.party.create('w', LEO, A); await t.party.join(TOM, B); t.a = await t.socket(A); t.b = await t.socket(B);
  t.say = (s, m) => t.party.webSocketMessage(s, JSON.stringify({ n: 1, ...m })); await t.say(t.a, { t: 'accept' });
  return t;
}
for (const fail of ['put', 'alarme']) test(`écriture en échec (${fail}) : rien ne change, la connexion est fermée, le coup renvoyé passe`, async () => {
  const t = await table(), before = JSON.stringify(t.party.party), sent = t.b.sent.length, move = { t: 'move', ply: 0, u: 'e2e4' };
  t.fail = fail; await t.say(t.a, move);
  assert.equal(t.a.closed, 1011); assert.equal(JSON.stringify(t.party.party), before); assert.equal(JSON.stringify(t.kept.get('partie')), before); assert.equal(t.b.sent.length, sent, 'l\'autre joueur ne voit rien');
  await assert.rejects(t.party.leave(A)); assert.equal(JSON.stringify(t.party.party), before);
  t.fail = null; const again = await t.socket(A); await t.say(again, move);
  assert.deepEqual(t.b.sent.at(-1).moves, ['e2e4']); assert.deepEqual(t.kept.get('partie').moves, ['e2e4']); assert.equal(again.closed, null);
});
test('création et arrivée en échec : aucune partie fantôme', async () => {
  const t = await table(); await t.party.erase(); t.fail = 'put';
  await assert.rejects(t.party.create('w', LEO, A)); assert.equal(t.party.party, null);
  t.fail = null; await t.party.create('w', LEO, A); t.fail = 'put'; await assert.rejects(t.party.join(TOM, B)); assert.equal(t.party.party.players.b, undefined);
});
test('une demande répétée n\'est pas réenregistrée', async () => {
  const t = await table(); await t.say(t.a, { t: 'resign' }); await t.say(t.a, { t: 'again' }); const n = t.writes;
  for (let i = 0; i < 4; i++) await t.say(t.a, { t: 'again' });
  assert.equal(t.writes, n); assert.equal(t.a.sent.at(-1).again, 'w', 'le joueur reçoit quand même une réponse');
});
