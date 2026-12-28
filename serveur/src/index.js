// Serveur des parties à distance : une « Partie » (Durable Object) par code d'invitation.
import { DurableObject } from 'cloudflare:workers';
import { ipKey } from './adresse.js';
import { CODE, isName, newCode } from './commun.js';
import { accepted, apply, colorOf, expiry, hostOf, isFull, isSeen, join, newParty, other, quit, sameView, view } from './regles.js';

const PROTOCOL = 'prof-echecs', TOKEN = /^[0-9a-f]{64}$/;
const FRESH = 60e3; // sans signe de vie depuis ce délai, un joueur n'est plus « en ligne »
const RETRY = 60e3; // délai avant un nouvel essai, quand un effacement a échoué
const FLOOD = { count: 30, window: 10e3 };
const hashOf = async (token) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token)))].map((b) => b.toString(16).padStart(2, '0')).join('');

export class Partie extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.rates = new Map();
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    ctx.blockConcurrencyWhile(async () => { this.party = (await ctx.storage.get('partie')) || null; });
  }
  // DUREE_MS raccourcit la vie des parties, pour les tests seulement.
  end(p) { return this.env.DUREE_MS ? p.at + Number(this.env.DUREE_MS) : expiry(p); }
  get until() { return this.end(this.party); }
  // La partie, sauf si elle a expiré sans que l'alarme soit encore passée.
  get live() { return this.party && Date.now() < this.until ? this.party : null; }
  // Enregistre d'abord, change l'état en mémoire ensuite : si l'écriture échoue, la partie reste telle qu'elle était.
  async save(next) {
    await this.ctx.storage.transaction(async (t) => { await t.put('partie', next); await t.setAlarm(this.end(next)); });
    this.party = next;
  }
  // Même ordre pour l'effacement. `deleteAll` retire aussi l'alarme. S'il échoue, la partie reste entière et une alarme réessaiera.
  async erase() {
    try { await this.ctx.storage.deleteAll(); } catch (e) { await this.later().catch(() => {}); throw e; }
    this.party = null;
    for (const ws of this.ctx.getWebSockets()) ws.close(4404, 'fin');
  }
  later() { return this.ctx.storage.setAlarm(Math.max(this.party ? this.until : 0, Date.now() + RETRY)); }
  async alarm() {
    if (this.party && Date.now() < this.until) return this.ctx.storage.setAlarm(this.until);
    // Une alarme qui sonne n'est plus programmée. Si `later` échoue aussi, l'erreur sort et Cloudflare relance l'alarme.
    try { await this.erase(); } catch (e) { console.error(e); await this.later(); }
  }

  async create(color, name, token) {
    const hash = await hashOf(token);
    if (this.live) return false;
    await this.save(newParty(color, { name, hash }, Date.now()));
    return true;
  }
  async join(name, token) {
    const hash = await hashOf(token), p = this.live;
    if (!p) return null;
    // Même clé : la réponse précédente s'était perdue, on la redonne.
    let color = colorOf(p, hash);
    if (!color) {
      if (isFull(p)) return null;
      const next = structuredClone(p);
      color = join(next, { name, hash });
      await this.save(next); this.broadcast();
    }
    return this.see(color);
  }
  async state(token) {
    const color = await this.who(token);
    return color && this.see(color);
  }
  // Celui qui a invité annule l'invitation, ou refuse le joueur qui vient d'entrer le code.
  async cancel(token) {
    const color = await this.who(token);
    if (!color || accepted(this.party) || color !== hostOf(this.party)) return false;
    await this.erase();
    return true;
  }
  // Quitte la partie pour de bon, et renvoie son dernier état : { last }. Avant l'acceptation, il n'y a rien à garder.
  // `seen` (facultatif) : ce que le joueur voyait en décidant. Si ce n'est plus vrai, rien ne change et il reçoit l'état actuel : { now }.
  async leave(token, seen) {
    const color = await this.who(token);
    if (!color) return null;
    if (seen && !sameView(this.party, seen)) return { now: this.see(color) };
    if (!accepted(this.party)) { await this.erase(); return { last: {} }; }
    const { hash } = this.party.players[color], next = structuredClone(this.party), empty = quit(next, color, Date.now());
    const last = view(next, color);
    if (empty) await this.erase();
    else {
      await this.save(next);
      for (const ws of this.ctx.getWebSockets(hash)) ws.close(4404, 'fin');
      this.broadcast();
    }
    return { last };
  }
  async who(token) { const hash = await hashOf(token); return this.live && colorOf(this.live, hash); }

  // Les couleurs changent à la revanche : la connexion est rattachée à la clé du joueur, pas à sa couleur.
  colorOfSocket(ws) { return this.party && colorOf(this.party, ws.deserializeAttachment().hash); }
  online(color) {
    return this.ctx.getWebSockets(this.party.players[color]?.hash || 'personne').some((ws) => ws.readyState === WebSocket.OPEN
      && Date.now() - Math.max(ws.deserializeAttachment().at, ws.deserializeAttachment().seen || 0, +(this.ctx.getWebSocketAutoResponseTimestamp(ws) || 0)) < FRESH);
  }
  see(color) { return view(this.party, color, this.online(other(color))); }
  send(ws, extra) { const c = this.colorOfSocket(ws); if (c) try { ws.send(JSON.stringify({ ...this.see(c), ...extra })); } catch { /* connexion déjà coupée */ } }
  broadcast() { for (const ws of this.ctx.getWebSockets()) this.send(ws); }

  // Ouverture de la connexion en direct. La clé est vérifiée avant d'accepter quoi que ce soit.
  async fetch(request) {
    const token = request.headers.get('x-cle'), color = await this.who(token);
    if (!color) return new Response(null, { status: 404 });
    const { hash } = this.party.players[color];
    for (const old of this.ctx.getWebSockets(hash)) old.close(4409, 'remplacee');
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server, [hash]);
    server.serializeAttachment({ hash, at: Date.now() });
    this.broadcast();
    return new Response(null, { status: 101, webSocket: client, headers: { 'sec-websocket-protocol': PROTOCOL } });
  }
  async webSocketMessage(ws, data) {
    const now = Date.now(), r = this.rates.get(ws);
    if (!r || now - r.from > FLOOD.window) this.rates.set(ws, { from: now, count: 1 });
    else if (++r.count > FLOOD.count) return ws.close(1008, 'trop de messages');
    if (typeof data !== 'string' || data.length > 200) return ws.close(1009, 'message trop long');
    if (!this.live) return ws.close(4404, 'fin');
    const color = this.colorOfSocket(ws);
    if (!color) return ws.close(4404, 'fin');
    ws.serializeAttachment({ ...ws.deserializeAttachment(), seen: now });
    let msg;
    try { msg = JSON.parse(data); } catch { msg = null; }
    const next = structuredClone(this.party), refused = apply(next, color, msg, now);
    if (refused) return this.send(ws, { refused });
    // Une demande répétée ne change rien : rien à enregistrer.
    if (JSON.stringify(next) === JSON.stringify(this.party)) return this.send(ws);
    // L'appli se reconnecte et renvoie son coup.
    try { await this.save(next); } catch { return ws.close(1011, 'enregistrement'); }
    this.broadcast();
  }
  webSocketClose(ws) { this.rates.delete(ws); if (this.party) this.broadcast(); }
  webSocketError(ws) { this.webSocketClose(ws); }
}

const json = (data, status = 200) => Response.json(data, { status });
async function body(request) {
  const size = Number(request.headers.get('content-length'));
  if (!size || size > 1000) return null;
  try { const v = await request.json(); return v && typeof v === 'object' ? v : null; } catch { return null; }
}

async function route(request, env) {
  const { pathname } = new URL(request.url), [, root, code, action, extra] = pathname.split('/');
  const lost = () => json({ error: 'introuvable' }, 404);
  if (root !== 'parties' || extra !== undefined) return lost();
  const ip = ipKey(request.headers.get('cf-connecting-ip'));
  const allowed = async (limiter) => (await limiter.limit({ key: ip })).success;
  const slow = () => json({ error: 'trop' }, 429);
  // Données gardées dans l'Union européenne. Le simulateur local ne connaît pas ce réglage.
  const parties = env.EUROPE === 'oui' ? env.PARTIES.jurisdiction('eu') : env.PARTIES, party = (c) => parties.get(parties.idFromName(c));

  if (code === undefined) {
    if (request.method !== 'POST') return lost();
    if (!await allowed(env.CREATIONS)) return slow();
    const b = await body(request), name = b?.name;
    if (!isName(name) || !TOKEN.test(b.token) || !['w', 'b', 'r'].includes(b.color)) return json({ error: 'demande' }, 400);
    const color = b.color === 'r' ? 'wb'[crypto.getRandomValues(new Uint8Array(1))[0] % 2] : b.color;
    for (let i = 0; i < 3; i++) {
      const c = newCode();
      if (await party(c).create(color, name, b.token)) return json({ code: c, color }, 201);
    }
    return json({ error: 'reessaie' }, 503);
  }
  if (!await allowed(action === 'rejoindre' ? env.ESSAIS : env.ACCES)) return slow();
  // Un code inconnu, expiré ou déjà utilisé reçoit toujours la même réponse.
  if (!CODE.test(code)) return lost();
  if (action === 'direct') {
    if (request.headers.get('upgrade')?.toLowerCase() !== 'websocket') return lost();
    // La clé voyage dans un en-tête chiffré, jamais dans l'adresse.
    const [protocol, token] = (request.headers.get('sec-websocket-protocol') || '').split(',').map((s) => s.trim());
    if (protocol !== PROTOCOL || !TOKEN.test(token)) return lost();
    return party(code).fetch('https://partie/', { headers: { upgrade: 'websocket', 'x-cle': token } });
  }
  if (request.method !== 'POST') return lost();
  const b = await body(request);
  if (!b || !TOKEN.test(b.token)) return json({ error: 'demande' }, 400);
  if (action === 'rejoindre') {
    if (!isName(b.name)) return json({ error: 'demande' }, 400);
    const v = await party(code).join(b.name, b.token);
    return v ? json(v) : lost();
  }
  if (action === 'etat') { const v = await party(code).state(b.token); return v ? json(v) : lost(); }
  if (action === 'annuler') return await party(code).cancel(b.token) ? json({}) : lost();
  if (action === 'quitter') {
    if (b.vu !== undefined && !isSeen(b.vu)) return json({ error: 'demande' }, 400);
    const v = await party(code).leave(b.token, b.vu);
    return !v ? lost() : v.now ? json(v.now, 409) : json(v.last);
  }
  return lost();
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('origin'), known = env.ORIGINES.split(',').includes(origin);
    // Une page web étrangère ne peut pas se servir du serveur.
    if (origin && !known) return json({ error: 'origine' }, 403);
    const cors = known ? { 'access-control-allow-origin': origin, vary: 'origin' } : {};
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...cors, 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400' } });
    let r;
    try { r = await route(request, env); } catch (e) { console.error(e); r = json({ error: 'panne' }, 500); }
    if (r.status === 101) return r;
    r = new Response(r.body, r);
    for (const [k, v] of Object.entries({ ...cors, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' })) r.headers.set(k, v);
    return r;
  },
};
